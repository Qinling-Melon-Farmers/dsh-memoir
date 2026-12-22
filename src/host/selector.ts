/**
 * Hot memory selector (roadmap §2.3) — picks the highest-value memory for
 * system-prompt injection under a token budget, and renders it compactly.
 *
 * Deterministic: fixed entries + budget + clock + language produce the same text (a
 * requirement for stable prompt prefixes). Include stable entry IDs. No sessionIds / timestamps /
 * repeated section labels in the injected text — those burn tokens without
 * changing behavior.
 */

import type { MemoirEntry, SectionKey } from './store.js'
import { hostCopy } from './i18n.js'
import type { MemoirLanguage } from './i18n.js'

/** Token budget for hot-memory injection. */
export interface MemoryBudget {
  /** Soft target: stop adding entries once reached. */
  targetTokens: number
  /** Hard ceiling: injected text never exceeds this. */
  hardMaxTokens: number
}

/** Defaults (roadmap §2.3 / config hotMemoryTokens / hotMemoryMaxTokens). */
export const DEFAULT_MEMORY_BUDGET: MemoryBudget = { targetTokens: 900, hardMaxTokens: 1200 }

/** Section weights for the v0.4 scoring (roadmap §2.3). */
export const SECTION_WEIGHTS: Record<SectionKey, number> = {
  actions: 4.0,
  lessons: 3.5,
  work: 2.0,
  note: 0.5,
}

/**
 * Canonical group render order inside the injected text. v0.4.2: work is
 * intentionally NOT a rendered group — work entries appear only in the
 * "Recent state" block, so the same work line is never injected twice.
 */
export const HOT_SECTION_ORDER: SectionKey[] = ['actions', 'lessons']

/** Recent-work entries shown in the "Recent state" block. */
export const RECENT_WORK_COUNT = 3

/** CJK-ish codepoint ranges counted as ~1 token each. */
function isCjk(cp: number): boolean {
  return (
    (cp >= 0x3000 && cp <= 0x303f) || // CJK punctuation
    (cp >= 0x3040 && cp <= 0x30ff) || // kana
    (cp >= 0x3400 && cp <= 0x9fff) || // CJK ideographs
    (cp >= 0xf900 && cp <= 0xfaff) || // CJK compat
    (cp >= 0xff00 && cp <= 0xffef) || // fullwidth forms
    (cp >= 0xac00 && cp <= 0xd7af)    // hangul
  )
}

/**
 * Conservative token approximation without a tokenizer library (roadmap
 * §2.3): CJK chars ≈ 1 token each, everything else ≈ 4 chars/token.
 */
export function estimateTokens(text: string): number {
  let cjk = 0
  let other = 0
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0
    if (isCjk(cp)) cjk++
    else other++
  }
  return Math.ceil(cjk + other / 4)
}

/** Recency decay: 1.0 now → ~0 toward very old entries. */
function recencyBoost(time: number, now: number): number {
  const ageDays = Math.max(0, now - time) / 86_400_000
  return 1.0 / (1 + ageDays / 30)
}

/** One scored candidate. */
interface ScoredEntry {
  entry: MemoirEntry
  score: number
}

/**
 * Score + order candidates deterministically:
 * section weight + recency decay + importance + pinned bonus;
 * ties break by newer time, then id. The selector applies these scores
 * within actions/lessons; its work quota stays ordered by time, then id.
 * note entries are excluded by default (roadmap §1.2 B: notes never enter
 * hot memory in v0.4).
 */
export function rankEntries(entries: MemoirEntry[], now = Date.now()): ScoredEntry[] {
  return entries
    .filter((e) => e.section !== 'note' && (e.status ?? 'active') === 'active')
    .map((entry) => ({
      entry,
      score: SECTION_WEIGHTS[entry.section] + recencyBoost(entry.time, now) + (entry.importance ?? 3) * 0.2 + (entry.pinned === true ? 2.5 : 0),
    }))
    .sort((a, b) => b.score - a.score || b.entry.time - a.entry.time || a.entry.id.localeCompare(b.entry.id))
}

/** Compact bullet for one entry: stable ID + title + content. */
export function compactLine(entry: MemoirEntry, language?: MemoirLanguage): string {
  const separator = language === undefined || language === 'zh' ? '：' : ': '
  const head = entry.title !== undefined && entry.title !== '' ? entry.title + separator : ''
  return '- [' + entry.id + '] ' + head + entry.content.replace(/\s+/g, ' ').trim()
}

/** The injected header line. */
export const HOT_MEMORY_HEADER = '[Project memory]'

/**
 * Render the selected entries into the compact injected block (roadmap
 * §2.3): Actions / Lessons / Recent state. Deterministic for a fixed input.
 */
export function renderHotMemory(selected: MemoirEntry[], language?: MemoirLanguage): string {
  // Undefined preserves the pre-v0.6 helper output for source consumers;
  // the plugin itself always supplies its live agent language.
  const copy = language === undefined ? undefined : hostCopy(language).hotMemory
  const lines: string[] = [copy?.header ?? HOT_MEMORY_HEADER]
  for (const section of HOT_SECTION_ORDER) {
    const group = selected.filter((e) => e.section === section)
    if (group.length === 0) continue
    const label = section === 'actions' ? (copy?.actions ?? 'Actions:') : (copy?.lessons ?? 'Lessons:')
    lines.push(label)
    for (const entry of group) lines.push(compactLine(entry, language))
    lines.push('')
  }
  // Recent state: the newest selected work entries (activity context).
  // Work entries render ONLY here (v0.4.2) — no duplicate "Work:" group.
  const recent = [...selected]
    .filter((e) => e.section === 'work')
    .sort((a, b) => b.time - a.time || a.id.localeCompare(b.id))
    .slice(0, RECENT_WORK_COUNT)
  if (recent.length > 0) {
    lines.push(copy?.recent ?? 'Recent state:')
    for (const entry of recent) lines.push(compactLine(entry, language))
  }
  return lines.join('\n').replace(/\n\n\n+/g, '\n\n').trim()
}

/** One selection result (diagnostics + injection). */
export interface HotMemoryResult {
  /** The injected block ('' when nothing was selected). */
  text: string
  /** Entries that made it into the block. */
  selected: MemoirEntry[]
  /** Total candidates considered (excluding note). */
  total: number
  /** Estimated tokens of the injected text. */
  estimatedTokens: number
}

/**
 * Fit the first selected entry to the hard ceiling without mutating it.
 * Shorten content first, and shorten the title only if it still prevents
 * the block from fitting. Prefixes end on code-point boundaries and carry
 * an ellipsis. Return undefined if even the localized header, section and
 * a title-free ellipsis cannot fit; the caller must skip that candidate.
 */
export function truncateEntryToBudget(entry: MemoirEntry, hardMaxTokens: number, language?: MemoirLanguage): MemoirEntry | undefined {
  const fits = (probe: MemoirEntry) => estimateTokens(renderHotMemory([probe], language)) <= hardMaxTokens
  if (fits(entry)) return entry

  // base is already known to fit. Keep the longest fitting prefix of the
  // original field, including its marker and all rendering overhead.
  function fitPrefix(field: 'title' | 'content', base: MemoirEntry): MemoirEntry {
    const cps = [...(entry[field] ?? '')]
    let result = base
    let lo = 1
    let hi = cps.length
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2)
      const probe = { ...base, [field]: cps.slice(0, mid).join('') + '…' }
      if (fits(probe)) {
        result = probe
        lo = mid + 1
      } else hi = mid - 1
    }
    return result
  }

  let base: MemoirEntry = { ...entry, content: '…' }
  if (!fits(base)) {
    base = { ...base, title: undefined }
    if (!fits(base)) return undefined
    base = fitPrefix('title', base)
  }
  return fitPrefix('content', base)
}

/**
 * Select hot memory under the budget. v0.4.2 quota-based order:
 *   1. newest work entries (Recent-state floor, 1~RECENT_WORK_COUNT)
 *   2. ranked actions
 *   3. ranked lessons
 *   4. remaining work entries, newest first
 * Pinned/importance scores apply within actions/lessons, not across these
 * groups or ahead of the recent-work floor. Skip candidates that exceed
 * the remaining hard budget and keep scanning for smaller entries. Stop
 * once an accepted entry reaches the soft target. An oversized first
 * selection is truncated if its minimal block fits; otherwise skip it.
 *
 * @param entries - one project's entries.
 * @param budget - token budget (defaults to DEFAULT_MEMORY_BUDGET).
 * @param now - clock for recency (injectable for deterministic tests).
 */
export function selectHotMemory(
  entries: MemoirEntry[],
  budget: MemoryBudget = DEFAULT_MEMORY_BUDGET,
  now = Date.now(),
  language?: MemoirLanguage,
): HotMemoryResult {
  const work = entries
    .filter((e) => e.section === 'work' && (e.status ?? 'active') === 'active')
    .sort((a, b) => b.time - a.time || a.id.localeCompare(b.id))
  const actions = rankEntries(entries.filter((e) => e.section === 'actions'), now).map((s) => s.entry)
  const lessons = rankEntries(entries.filter((e) => e.section === 'lessons'), now).map((s) => s.entry)
  const candidates = [...work.slice(0, RECENT_WORK_COUNT), ...actions, ...lessons, ...work.slice(RECENT_WORK_COUNT)]
  const selected: MemoirEntry[] = []
  const selectedIds = new Set<string>()
  let selectedWork = 0
  for (const entry of candidates) {
    if (selectedIds.has(entry.id)) continue
    // The renderer shows at most three work entries. Never count a hidden
    // tail entry as injected; skipped earlier work can still be backfilled.
    if (entry.section === 'work' && selectedWork >= RECENT_WORK_COUNT) continue
    let candidate = entry
    const probe = selected.length === 0 ? [entry] : [...selected, entry]
    let tokens = estimateTokens(renderHotMemory(probe, language))
    if (tokens > budget.hardMaxTokens) {
      if (selected.length > 0) continue
      // Preserve the first candidate (especially recent work) when its
      // truncated block fits. A tiny ceiling may require an empty result.
      const truncated = truncateEntryToBudget(entry, budget.hardMaxTokens, language)
      if (truncated === undefined) continue
      candidate = truncated
      tokens = estimateTokens(renderHotMemory([candidate], language))
    }
    selected.push(candidate)
    selectedIds.add(candidate.id)
    if (candidate.section === 'work') selectedWork++
    if (tokens >= budget.targetTokens) break
  }
  const text = selected.length === 0 ? '' : renderHotMemory(selected, language)
  return {
    text,
    selected,
    total: rankEntries(entries, now).length,
    estimatedTokens: estimateTokens(text),
  }
}
