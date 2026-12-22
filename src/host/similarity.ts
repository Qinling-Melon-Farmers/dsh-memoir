/**
 * Similar-memory governance for v0.5.6.
 *
 * Retrieval remains lexical and local: the existing BM25 index supplies a
 * small candidate set, then query-relative BM25, title similarity, and Token
 * Jaccard are fused into an explainable score. The classifier is deliberately
 * conservative: it only surfaces duplicate/conflict candidates and never
 * mutates the store by itself.
 */

import type { EntryPayload, MemoirEntry } from './store.js'
import { tokenizeQuery, type RankedEntry, type RetrievalEngine } from './retrieval.js'

export type SimilarityKind = 'duplicate' | 'conflict'

export type SimilarityReason =
  | 'exact-content'
  | 'exact-title'
  | 'high-title-overlap'
  | 'high-token-overlap'
  | 'bm25-candidate'
  | 'same-topic-different-content'

export interface SimilarityComponents {
  /** Query-relative BM25 score in [0, 1]; never presented as a global percentage. */
  bm25: number
  /** Title token similarity in [0, 1]. */
  title: number
  /** Combined title/body Token Jaccard in [0, 1]. */
  tokenJaccard: number
}

export interface SimilarityCandidate {
  kind: SimilarityKind
  score: number
  components: SimilarityComponents
  reasons: SimilarityReason[]
  entry: MemoirEntry
  projectPath: string
}

/** Public calibration constants: fixed-set tests guard changes to these gates. */
export const SIMILARITY_POLICY = {
  retrievalCandidates: 24,
  outputCandidates: 5,
  duplicateTokenJaccard: 0.78,
  duplicateExactTitleTokenJaccard: 0.45,
  conflictTitleSimilarity: 0.62,
  conflictTokenJaccard: 0.24,
  conflictUntitledTokenJaccard: 0.5,
} as const

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim()
}

function tokenSet(value: string): Set<string> {
  return new Set(tokenizeQuery(value))
}

/** Jaccard overlap of the same multilingual/code/path tokens used by BM25. */
export function tokenJaccard(left: string, right: string): number {
  const a = tokenSet(left)
  const b = tokenSet(right)
  if (a.size === 0 || b.size === 0) return 0
  let intersection = 0
  for (const token of a) if (b.has(token)) intersection++
  return intersection / (a.size + b.size - intersection)
}

/** Exact-normalized title match, otherwise title Token Jaccard. */
export function titleSimilarity(left?: string, right?: string): number {
  if (left === undefined || right === undefined) return 0
  const a = normalizeText(left)
  const b = normalizeText(right)
  if (a === '' || b === '') return 0
  return a === b ? 1 : tokenJaccard(a, b)
}

function roundScore(value: number): number {
  return Math.round(Math.max(0, Math.min(1, value)) * 10_000) / 10_000
}

function combinedText(value: Pick<EntryPayload, 'title' | 'content'> | Pick<MemoirEntry, 'title' | 'content'>): string {
  return `${value.title ?? ''}\n${value.content}`.trim()
}

function classify(
  payload: EntryPayload,
  ranked: RankedEntry,
  bm25: number,
): Omit<SimilarityCandidate, 'entry' | 'projectPath'> | undefined {
  const entry = ranked.entry
  const incomingContent = normalizeText(payload.content)
  const existingContent = normalizeText(entry.content)
  const exactContent = incomingContent !== '' && incomingContent === existingContent
  const incomingTitle = payload.title === undefined ? '' : normalizeText(payload.title)
  const existingTitle = entry.title === undefined ? '' : normalizeText(entry.title)
  const exactTitle = incomingTitle !== '' && incomingTitle === existingTitle
  const title = titleSimilarity(payload.title, entry.title)
  const tokens = tokenJaccard(combinedText(payload), combinedText(entry))
  const score = roundScore(0.3 * bm25 + 0.35 * title + 0.35 * tokens)

  // Different values, conditions and polarity must never collapse into a duplicate.
  const polarity = (s: string): boolean => /\b(?:not|never|no|disable|disabled|without)\b|\u4e0d|\u7981\u6b62|\u7981\u7528|\u65e0\u9700/.test(s)
  const conditions = (s: string): string[] => (s.match(/\b(?:if|when|unless|only|windows|linux|production|development)\b|\u5982\u679c|\u4ec5\u5f53|\u9664\u975e|\u751f\u4ea7\u73af\u5883|\u5f00\u53d1\u73af\u5883/g) ?? []).sort()
  const values = (s: string): string[] => (s.match(/\b(?:v)?\d+(?:\.\d+)*\b/g) ?? []).sort()
  const differs = (a: string[], b: string[]): boolean => JSON.stringify(a) !== JSON.stringify(b)
  const paths = (s: string): string[] => (s.match(/(?:[\w.-]+[\\/])+[\w.-]+/g) ?? []).map(p => p.replace(/\\/g, '/')).sort()
  const identifiers = (s: string): string[] => (s.match(/\b[a-z]+(?:_[a-z0-9]+)+\b/g) ?? []).sort()
  const incompatibleAnchors = (a: string[], b: string[]): boolean => a.length > 0 && b.length > 0 && !a.some(x => b.includes(x))
  const anchorDiff = incompatibleAnchors(paths(incomingContent), paths(existingContent)) || incompatibleAnchors(identifiers(incomingContent), identifiers(existingContent))
  const conditionDiff = differs(conditions(incomingContent), conditions(existingContent))
  const incomingValues = values(incomingContent)
  const existingValues = values(existingContent)
  const valueDiff = incomingValues.length > 0 && existingValues.length > 0 && differs(incomingValues, existingValues)
  const auth = (s: string): string[] => (s.match(/\bnpm token\b|\boidc\b|\btrusted publishing\b/g) ?? []).sort()
  const authDiff = incompatibleAnchors(auth(incomingContent), auth(existingContent))
  const polarityDiff = polarity(incomingContent) !== polarity(existingContent)
  const explicitChange = /\b(?:replace|instead|switch|migrate|supersede)\b|\u6539\u7528|\u66ff\u4ee3|\u53d6\u4ee3|\u8fc1\u79fb|\u6539\u4e3a/.test(incomingContent)
  const duplicate = exactContent || (!anchorDiff && !conditionDiff && !valueDiff && !authDiff && !polarityDiff && !explicitChange && (
    tokens >= SIMILARITY_POLICY.duplicateTokenJaccard
    || (exactTitle && tokenJaccard(payload.content, entry.content) >= 0.7)
  ))
  // A shared title is a topic signal, not evidence of contradictory claims.
  const conflict = !duplicate && !anchorDiff && !conditionDiff && (exactTitle || title >= 0.62) &&
    (explicitChange || authDiff || ((valueDiff || polarityDiff) && tokens >= 0.24))
  if (!duplicate && !conflict) return undefined

  const reasons: SimilarityReason[] = []
  if (exactContent) reasons.push('exact-content')
  if (exactTitle) reasons.push('exact-title')
  else if (title >= SIMILARITY_POLICY.conflictTitleSimilarity) reasons.push('high-title-overlap')
  if (tokens >= SIMILARITY_POLICY.conflictTokenJaccard) reasons.push('high-token-overlap')
  if (bm25 >= 0.5) reasons.push('bm25-candidate')
  if (conflict) reasons.push('same-topic-different-content')

  return {
    kind: duplicate ? 'duplicate' : 'conflict',
    score,
    components: { bm25: roundScore(bm25), title: roundScore(title), tokenJaccard: roundScore(tokens) },
    reasons,
  }
}

/**
 * Return only actionable duplicate/conflict candidates for a prospective
 * record. Raw BM25 is normalized against this query's strongest hit because
 * BM25 magnitudes are not comparable across different queries.
 */
export function findSimilarMemories(
  retrieval: RetrievalEngine,
  cwd: string,
  payload: EntryPayload,
  limit = SIMILARITY_POLICY.outputCandidates,
): SimilarityCandidate[] {
  const query = combinedText(payload).slice(0, 4_000)
  if (tokenizeQuery(query).length === 0) return []
  const ranked = retrieval.cachedSearch(query, { cwd, status: 'active' }).slice(0, SIMILARITY_POLICY.retrievalCandidates)
  const maxBm25 = ranked.reduce((max, candidate) => Math.max(max, candidate.score), 0)
  if (maxBm25 <= 0) return []
  return ranked
    .flatMap((candidate) => {
      const classification = classify(payload, candidate, candidate.score / maxBm25)
      return classification === undefined
        ? []
        : [{ ...classification, entry: candidate.entry, projectPath: candidate.projectPath }]
    })
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'duplicate' ? -1 : 1
      return b.score - a.score || b.entry.time - a.entry.time || a.entry.id.localeCompare(b.entry.id)
    })
    .slice(0, Math.max(1, Math.floor(limit)))
}

/** Weak lexical suggestions only; callers must not treat these as write blockers. */
export function findRelatedMemories(
  retrieval: RetrievalEngine, cwd: string, payload: EntryPayload,
  limit = SIMILARITY_POLICY.outputCandidates,
): Array<Omit<SimilarityCandidate, 'kind'> & { kind: 'related' }> {
  const query = combinedText(payload).slice(0, 4000)
  if (tokenizeQuery(query).length === 0) return []
  const ranked = retrieval.cachedSearch(query, { cwd, status: 'active' }).slice(0, SIMILARITY_POLICY.retrievalCandidates)
  const max = ranked.reduce((m, r) => Math.max(m, r.score), 0)
  if (max <= 0) return []
  return ranked.flatMap(r => {
    const bm25 = r.score / max
    if (classify(payload, r, bm25)) return []
    const title = titleSimilarity(payload.title, r.entry.title)
    const tokens = tokenJaccard(combinedText(payload), combinedText(r.entry))
    const tags = new Set((payload.tags ?? []).map(tag => normalizeText(tag)))
    const sharedTag = (r.entry.tags ?? []).some(tag => tags.has(normalizeText(tag)))
    if (title < 0.2 && tokens < 0.15 && !sharedTag) return []
    return [{ kind: 'related' as const, score: roundScore(0.3 * bm25 + 0.35 * title + 0.35 * tokens + (sharedTag ? 0.05 : 0)),
      components: { bm25: roundScore(bm25), title: roundScore(title), tokenJaccard: roundScore(tokens) },
      reasons: ['bm25-candidate' as const], entry: r.entry, projectPath: r.projectPath }]
  }).sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id)).slice(0, Math.max(0, Math.floor(limit)))
}

export interface ProjectHealthFinding {
  kind: 'duplicate' | 'conflict' | 'stale'
  id: string
  otherId?: string
  score: number
  reasons: string[]
}

/** The caller supplies the project entries; postings bound work even for common terms. */
export function inspectProjectHealth(retrieval: RetrievalEngine, cwd: string, entries: MemoirEntry[], now: number): ProjectHealthFinding[] {
  const active = entries.filter(e => (e.status ?? 'active') === 'active')
  const byId = new Map(active.map(e => [e.id, e]))
  const index = retrieval.ensureIndex()
  const seen = new Set<string>()
  const findings: ProjectHealthFinding[] = []
  for (const entry of active) {
    const updatedAt = (entry as MemoirEntry & { updatedAt?: number }).updatedAt ?? entry.time
    if (Number.isFinite(updatedAt) && now - updatedAt >= 90 * 86_400_000) {
      findings.push({ kind: 'stale', id: entry.id, score: 1, reasons: ['not-reviewed-for-90-days'] })
    }
    const terms = tokenizeQuery(combinedText(entry).slice(0, 4000))
      .sort((a, b) => (index.body.get(a)?.size ?? 0) + (index.title.get(a)?.size ?? 0) - (index.body.get(b)?.size ?? 0) - (index.title.get(b)?.size ?? 0))
      .slice(0, 32)
    const candidates = new Set<string>()
    for (const term of terms) {
      for (const field of [index.title, index.body]) {
        let visited = 0
        for (const id of field.get(term)?.keys() ?? []) {
          if (++visited > 100) break
          if (id !== entry.id && byId.has(id)) candidates.add(id)
          if (candidates.size >= SIMILARITY_POLICY.retrievalCandidates) break
        }
        if (candidates.size >= SIMILARITY_POLICY.retrievalCandidates) break
      }
      if (candidates.size >= SIMILARITY_POLICY.retrievalCandidates) break
    }
    for (const id of candidates) {
      const pair = JSON.stringify([entry.id, id].sort())
      if (seen.has(pair)) continue
      seen.add(pair)
      const other = byId.get(id)!
      const result = classify(entry, { entry: other, projectPath: cwd, score: 1 }, 1)
      if (result) findings.push({ kind: result.kind, id: entry.id, otherId: id, score: result.score, reasons: result.reasons })
    }
  }
  return findings
}
