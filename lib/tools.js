/**
 * Agent tools for dsh-memoir: memoir_record (persist one work / lesson /
 * action / note entry), memoir_update (edit lifecycle state), and memoir_read
 * (read project / global memory). All tools resolve the caller's workspace
 * from the executing agent's session cwd and delegate persistence to the
 * structured MemoirStore.
 *
 * v0.3.1: section headers no longer duplicate "##"; project/global reads are
 * bounded by internal hard caps; descriptions and renders are trimmed.
 * v0.4.0: memoir_read gains limit (default 8, max 30) and detail
 * (compact default / full) so reads are cheap by default.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { entryRevision, MEMOIR_STATUSES, SECTION_KEYS, formatTime, projectTitle, validateEntryUpdate } from './store.js';
import { governedRecord } from './governance.js';
import { findRelatedMemories } from './similarity.js';
import { maintenanceCopy, DEFAULT_MEMOIR_LANGUAGE, hostCopy, languageFrom, sectionCopy } from './i18n.js';
import { writeReceiptMeta } from './activity.js';
/** JSON is authoritative even when regenerating PROJECT_MEMORY.md then fails. */
function trackWrite(store, exec, hooks, mutate) {
    const before = store.currentRevision();
    try {
        const value = mutate();
        return { value, persisted: store.currentRevision() !== before };
    }
    finally {
        if (store.currentRevision() !== before)
            hooks?.written?.(exec);
    }
}
/** One text content block (the only render shape these tools emit). */
export function text(value) {
    return [{ type: 'text', text: value }];
}
/** Resolve the original project, not alpha.2's mutable execution directory. */
export function resolveWorkspace(exec) {
    const cwd = exec?.agent?.session?.header?.cwd;
    return typeof cwd === 'string' && cwd !== '' ? cwd : undefined;
}
/** Internal hard caps: bound read output regardless of stored volume. */
export const READ_GLOBAL_MAX_ENTRIES_PER_PROJECT = 50;
export const READ_OUTPUT_MAX_CHARS = 16000;
/**
 * Resolve trusted source metadata from the executing agent. The tool runtime
 * does not expose a turn field directly: the public projection tracks the
 * matching tool/call before dispatch. rootCallId also covers code-mode nested
 * dispatches. Missing/evicted turn data degrades to session-only provenance.
 */
export function resolveMemorySource(exec, hooks) {
    const sessionId = exec?.agent?.id === undefined ? undefined : String(exec.agent.id);
    let turnId;
    const callIds = new Set();
    if (exec?.callId !== undefined)
        callIds.add(String(exec.callId));
    if (exec?.rootCallId !== undefined)
        callIds.add(String(exec.rootCallId));
    const activity = exec === undefined ? undefined : hooks?.activity(exec);
    if (activity !== undefined && activity.turn >= 1 && activity.calls.some(id => callIds.has(id))) {
        // Separate wrap-up turns preserve the original work's source link. Tool
        // matching is still required; uncorrelated calls never borrow provenance.
        turnId = activity.distilling && activity.originTurn !== null ? activity.originTurn : activity.turn;
    }
    if (sessionId === undefined && turnId === undefined)
        return undefined;
    return {
        ...(sessionId !== undefined ? { sessionId } : {}),
        ...(turnId !== undefined ? { turnId } : {}),
    };
}
/** Full-detail entry line (time + label + title + content). */
export function renderEntryFull(entry, language = DEFAULT_MEMOIR_LANGUAGE) {
    const label = sectionCopy(entry.section, language).label;
    const when = formatTime(entry.time);
    const head = entry.title !== undefined ? entry.title + ' — ' : '';
    return '- [' + entry.id + '] [' + when + '] [' + label + '] ' + head + entry.content;
}
/** Compact one-line entry (id + title + collapsed single-line content). */
export function renderEntryCompact(entry, maxContent = 200) {
    const head = entry.title !== undefined && entry.title !== '' ? entry.title + ' — ' : '';
    const oneLine = entry.content.replace(/\s+/g, ' ').trim();
    const body = oneLine.length > maxContent ? oneLine.slice(0, maxContent) + '…' : oneLine;
    return '- [' + entry.id + '] ' + head + body;
}
/** Append a truncation note when the limit clipped the output. */
function clippedNote(total, shown, language) {
    return hostCopy(language).read.clipped(total, shown);
}
/**
 * Incremental output budget (v0.4.2): blocks are appended in RANK order and
 * the budget stops accepting once the char cap is reached. This preserves
 * the highest-ranked head of the result set — the old tail slice kept the
 * bottom of the list and dropped exactly the entries the ranking put first.
 */
class OutputBudget {
    parts = [];
    used = 0;
    overflow = false;
    max;
    constructor(max) {
        this.max = max;
    }
    /** Add one block; returns false once the budget is exhausted. */
    add(text) {
        if (text === '')
            return true;
        if (this.overflow)
            return false;
        const cost = this.used === 0 ? text.length : text.length + 2; // two-char newline separator
        if (this.used + cost > this.max) {
            this.overflow = true;
            return false;
        }
        this.parts.push(text);
        this.used += cost;
        return true;
    }
    get text() {
        return this.parts.join('\n\n');
    }
    get clipped() {
        return this.overflow;
    }
}
/** Append grouped entries ('## section' headers + bullets) into the budget. */
function appendGrouped(budget, entries, renderEntry, language) {
    let shown = 0;
    let lastSection = '';
    for (const entry of entries) {
        if (entry.section !== lastSection) {
            lastSection = entry.section;
            if (!budget.add('## ' + sectionCopy(entry.section, language).label))
                break;
        }
        if (!budget.add(renderEntry(entry)))
            break;
        shown++;
    }
    return shown;
}
function candidateValue(candidate) {
    const content = candidate.entry.content.length > 600
        ? candidate.entry.content.slice(0, 600) + '…'
        : candidate.entry.content;
    return {
        id: candidate.entry.id,
        revision: entryRevision(candidate.entry),
        kind: candidate.kind,
        ...(candidate.entry.title !== undefined ? { title: candidate.entry.title } : {}),
        content,
        score: candidate.score,
        bm25: candidate.components.bm25,
        titleSimilarity: candidate.components.title,
        tokenJaccard: candidate.components.tokenJaccard,
        reasons: candidate.reasons,
    };
}
/** The record tool: persist one memory entry with pre-write governance. */
export function memoirRecordTool(store, retrieval, languageSource = DEFAULT_MEMOIR_LANGUAGE, hooks) {
    const currentLanguage = () => languageFrom(languageSource);
    const initial = hostCopy(currentLanguage()).record;
    return defineTool({
        name: 'memoir_record',
        description: initial.description + ' ' + hostCopy(currentLanguage()).guidance,
        parameters: {
            section: {
                type: 'string',
                required: true,
                enum: [...SECTION_KEYS],
                description: initial.section,
            },
            title: {
                type: 'string',
                description: initial.title,
            },
            content: {
                type: 'string',
                required: true,
                description: initial.content,
            },
            importance: {
                type: 'number',
                description: initial.importance,
            },
            pinned: {
                type: 'boolean',
                description: initial.pinned,
            },
            supersedes: {
                type: 'array',
                description: initial.supersedes,
            },
            tags: {
                type: 'array',
                description: initial.tags,
            },
            resolution: {
                type: 'string',
                enum: ['update', 'supersede', 'force-record'],
                description: initial.resolution,
            },
            expectedRevision: { type: 'string', description: maintenanceCopy[currentLanguage()].revision },
            targetId: {
                type: 'string',
                description: initial.targetId,
            },
        },
        output: {
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    section: { type: 'string', required: true },
                    action: { type: 'string', required: true, enum: ['recorded', 'needs-resolution', 'updated', 'superseded', 'force-recorded'] },
                    recorded: { type: 'boolean', required: true },
                    persisted: { type: 'boolean', required: true },
                    id: { type: 'string' },
                    title: { type: 'string' },
                    projectFile: { type: 'string' },
                    globalIndex: { type: 'string' },
                    recordedAt: { type: 'string' },
                    related: { type: 'string' },
                    candidates: {
                        type: 'array',
                        required: true,
                        items: {
                            type: 'object',
                            additionalProperties: false,
                            properties: {
                                id: { type: 'string', required: true },
                                revision: { type: 'string', required: true },
                                kind: { type: 'string', required: true, enum: ['duplicate', 'conflict'] },
                                title: { type: 'string' },
                                content: { type: 'string', required: true },
                                score: { type: 'number', required: true },
                                bm25: { type: 'number', required: true },
                                titleSimilarity: { type: 'number', required: true },
                                tokenJaccard: { type: 'number', required: true },
                                reasons: { type: 'array', required: true, items: { type: 'string' } },
                            },
                        },
                    },
                },
            },
            presentationMeta: (_args, value) => writeReceiptMeta(value.persisted),
            render: (_args, value) => {
                const copy = hostCopy(currentLanguage()).record;
                if (value.action === 'needs-resolution') {
                    const candidates = value.candidates.map((candidate) => `- ${candidate.kind} [${candidate.id}] revision=${candidate.revision} ${candidate.title ?? ''} ${candidate.content.slice(0, 140)} ` +
                        `(score=${candidate.score.toFixed(3)}, bm25=${candidate.bm25.toFixed(3)}, title=${candidate.titleSimilarity.toFixed(3)}, jaccard=${candidate.tokenJaccard.toFixed(3)})`).join('\n');
                    return text(`${copy.needsResolution(value.candidates.length)}\n${candidates}\n${copy.resolutionInstruction} expectedRevision: ${maintenanceCopy[currentLanguage()].revision}`);
                }
                const verb = value.action === 'updated' ? copy.updated : value.action === 'superseded' ? copy.superseded : copy.recorded;
                return text(verb + ' [' + value.section + '] ' + (value.title !== undefined && value.title !== '' ? value.title + ' ' : '') + '(id: ' + value.id + ')' + (value.related ? '\n' + value.related : ''));
            },
        },
        async execute(args, exec) {
            hooks?.assertAllowed?.(exec);
            exec?.signal?.throwIfAborted();
            const language = currentLanguage();
            const cwd = resolveWorkspace(exec);
            if (cwd === undefined) {
                throw new Error(hostCopy(language).record.noWorkspace);
            }
            const related = !args.resolution && !args.supersedes?.length
                ? findRelatedMemories(retrieval, cwd, { section: args.section, content: args.content, title: args.title }).slice(0, 2) : [];
            const { value: result, persisted } = trackWrite(store, exec, hooks, () => governedRecord(store, retrieval, cwd, {
                section: args.section,
                ...(args.title !== undefined ? { title: args.title } : {}),
                content: args.content,
                ...(args.importance !== undefined ? { importance: args.importance } : {}),
                ...(args.pinned !== undefined ? { pinned: args.pinned } : {}),
                ...(args.supersedes !== undefined ? { supersedes: args.supersedes } : {}),
                ...(args.tags !== undefined ? { tags: args.tags } : {}),
            }, {
                source: resolveMemorySource(exec, hooks),
                language,
                ...(args.resolution !== undefined ? { resolution: args.resolution } : {}),
                expectedRevision: args.expectedRevision,
                ...(args.targetId !== undefined ? { targetId: args.targetId } : {}),
            }));
            const candidates = result.candidates.map(candidateValue);
            if (result.entry === undefined) {
                return { section: args.section, action: result.action, recorded: result.recorded, persisted, candidates };
            }
            const entry = result.entry;
            return {
                section: entry.section,
                action: result.action,
                recorded: result.recorded,
                persisted,
                id: entry.id,
                ...(entry.title !== undefined ? { title: entry.title } : {}),
                // record() already regenerated the project file — never write twice.
                projectFile: store.projectFilePath(cwd),
                globalIndex: store.path,
                recordedAt: formatTime(entry.time),
                ...(related.length ? { related: maintenanceCopy[language].related + ' ' + related.map(c => '[' + c.entry.id + '] ' + (c.entry.title || c.entry.content).slice(0, 64)).join(' · ') } : {}),
                candidates,
            };
        },
    });
}
/** Update one existing entry while preserving its id and creation time. */
export function memoirUpdateTool(store, languageSource = DEFAULT_MEMOIR_LANGUAGE, hooks) {
    const currentLanguage = () => languageFrom(languageSource);
    const initial = hostCopy(currentLanguage()).update;
    return defineTool({
        name: 'memoir_update',
        description: initial.description,
        parameters: {
            expectedRevision: { type: 'string', description: maintenanceCopy[currentLanguage()].revision },
            id: {
                type: 'string',
                required: true,
                description: initial.id,
            },
            section: {
                type: 'string',
                enum: [...SECTION_KEYS],
                description: initial.section,
            },
            title: {
                type: 'string',
                description: initial.title,
            },
            content: {
                type: 'string',
                description: initial.content,
            },
            importance: {
                type: 'number',
                description: initial.importance,
            },
            pinned: {
                type: 'boolean',
                description: initial.pinned,
            },
            status: {
                type: 'string',
                enum: [...MEMOIR_STATUSES],
                description: initial.status,
            },
            supersedes: {
                type: 'array',
                description: initial.supersedes,
            },
            tags: {
                type: 'array',
                description: initial.tags,
            },
        },
        output: {
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    id: { type: 'string', required: true },
                    section: { type: 'string', required: true },
                    status: { type: 'string', required: true },
                    updated: { type: 'boolean', required: true },
                    persisted: { type: 'boolean', required: true },
                },
            },
            presentationMeta: (_args, value) => writeReceiptMeta(value.persisted),
            render: (_args, value) => text(hostCopy(currentLanguage()).update.rendered + ' [' + value.section + '] (id: ' + value.id + ', status: ' + value.status + ')'),
        },
        async execute(args, exec) {
            hooks?.assertAllowed?.(exec);
            exec?.signal?.throwIfAborted();
            const language = currentLanguage();
            const copy = hostCopy(language).update;
            const cwd = resolveWorkspace(exec);
            if (cwd === undefined) {
                throw new Error(copy.noWorkspace);
            }
            const patch = {
                ...(args.section !== undefined ? { section: args.section } : {}),
                ...(args.title !== undefined ? { title: args.title } : {}),
                ...(args.content !== undefined ? { content: args.content } : {}),
                ...(args.importance !== undefined ? { importance: args.importance } : {}),
                ...(args.pinned !== undefined ? { pinned: args.pinned } : {}),
                ...(args.status !== undefined ? { status: args.status } : {}),
                ...(args.supersedes !== undefined ? { supersedes: args.supersedes } : {}),
                ...(args.tags !== undefined ? { tags: args.tags } : {}),
            };
            const validation = validateEntryUpdate(patch, language);
            if (validation !== undefined)
                throw new Error(validation);
            const { value: entry, persisted } = trackWrite(store, exec, hooks, () => store.update(cwd, args.id, patch, { expectedRevision: args.expectedRevision, sourceSession: exec?.agent?.id === undefined ? undefined : String(exec.agent.id) }));
            if (entry === undefined)
                throw new Error(copy.notFound(args.id));
            return { id: entry.id, section: entry.section, status: entry.status ?? 'active', updated: true, persisted };
        },
    });
}
/** The read tool: project / global / all memory with optional filters. */
export function memoirReadTool(store, options, retrieval, languageSource = DEFAULT_MEMOIR_LANGUAGE, hooks) {
    const currentLanguage = () => languageFrom(languageSource);
    const currentOptions = () => {
        const value = typeof options === 'function' ? options() : options;
        const defaultLimit = Math.max(1, Math.floor(value?.defaultLimit ?? 8));
        const maxLimit = Math.max(defaultLimit, Math.floor(value?.maxLimit ?? 30));
        return { defaultLimit, maxLimit };
    };
    const initial = currentOptions();
    const initialCopy = hostCopy(currentLanguage()).read;
    return defineTool({
        name: 'memoir_read',
        description: initialCopy.description(initial.defaultLimit),
        parameters: {
            id: { type: 'string', description: maintenanceCopy[currentLanguage()].id },
            scope: {
                type: 'string',
                enum: ['project', 'global', 'all'],
                description: initialCopy.scope,
            },
            section: {
                type: 'string',
                enum: [...SECTION_KEYS],
                description: initialCopy.section,
            },
            query: {
                type: 'string',
                description: initialCopy.query,
            },
            limit: {
                type: 'number',
                description: initialCopy.limit(initial.defaultLimit, initial.maxLimit),
            },
            detail: {
                type: 'string',
                enum: ['compact', 'full'],
                description: initialCopy.detail,
            },
        },
        output: {
            schema: {
                type: 'object',
                additionalProperties: false,
                properties: {
                    text: { type: 'string', required: true },
                },
            },
            render: (_args, value) => text(value.text),
        },
        async execute(args, exec) {
            hooks?.assertAllowed?.(exec);
            const language = currentLanguage();
            const copy = hostCopy(language).read;
            const { defaultLimit, maxLimit } = currentOptions();
            const scope = args.scope ?? 'project';
            const cwd = resolveWorkspace(exec);
            const detail = args.detail ?? 'compact';
            if (args.id !== undefined) {
                if (!cwd || scope !== 'project' || args.query !== undefined || args.section !== undefined ||
                    !args.id.trim() || hooks?.projectFilter?.()(cwd) === false)
                    throw new Error(maintenanceCopy[language].id);
                const entry = store.entries(cwd).find(e => e.id === args.id && (e.status ?? 'active') === 'active');
                if (!entry)
                    return { text: copy.projectEmpty(cwd, true) };
                const line = detail === 'full' ? renderEntryFull(entry, language) : renderEntryCompact(entry);
                return { text: ('revision=' + entryRevision(entry) + '\n' + line).slice(0, READ_OUTPUT_MAX_CHARS) };
            }
            const rawLimit = typeof args.limit === 'number' && Number.isFinite(args.limit) ? Math.floor(args.limit) : defaultLimit;
            const limit = Math.min(maxLimit, Math.max(1, rawLimit));
            const renderEntry = detail === 'full'
                ? (entry) => renderEntryFull(entry, language)
                : renderEntryCompact;
            const query = typeof args.query === 'string' ? args.query.toLowerCase() : '';
            const matches = (s) => (query === '' ? true : String(s).toLowerCase().includes(query));
            const filterEntry = (e) => (e.status ?? 'active') === 'active' &&
                (args.section === undefined || e.section === args.section) && matches((e.title ?? '') + ' ' + e.content);
            // v0.4.2: output is assembled through a rank-order budget — the top of
            // the ranked list always survives truncation.
            const budget = new OutputBudget(READ_OUTPUT_MAX_CHARS);
            const renderedIds = new Set();
            let totalShown = 0;
            if (scope === 'project' || (scope === 'all' && cwd !== undefined)) {
                if (cwd === undefined) {
                    budget.add(copy.noWorkspace);
                }
                else {
                    // v0.4.1: query → ranked recall (BM25 + boosts), no query → newest first.
                    const ranked = query !== '' && retrieval !== undefined
                        ? retrieval.cachedSearch(query, { section: args.section, cwd, limit, detail })
                        : [];
                    if (ranked.length > 0) {
                        const entries = ranked.slice(0, limit).map((r) => r.entry);
                        const shown = appendGrouped(budget, entries, renderEntry, language);
                        totalShown += shown;
                        for (const entry of entries.slice(0, shown))
                            renderedIds.add(entry.id);
                        // In all scope the global pass can still display the remainder.
                        if (scope === 'project' && ranked.length > shown)
                            budget.add(clippedNote(ranked.length, shown, language));
                    }
                    else {
                        const matched = store.entries(cwd).filter(filterEntry);
                        if (matched.length === 0) {
                            budget.add(copy.projectEmpty(cwd, query !== '' || args.section !== undefined));
                        }
                        else {
                            const entries = matched.slice(-limit);
                            const shown = appendGrouped(budget, entries, renderEntry, language);
                            totalShown += shown;
                            for (const entry of entries.slice(0, shown))
                                renderedIds.add(entry.id);
                            if (scope === 'project' && matched.length > shown)
                                budget.add(clippedNote(matched.length, shown, language));
                        }
                    }
                }
            }
            if (scope === 'global' || scope === 'all') {
                const allowed = hooks?.projectFilter?.() ?? (() => true);
                const ranked = query !== '' && retrieval !== undefined
                    ? retrieval.cachedSearch(query, { section: args.section, limit, detail })
                    : [];
                if (ranked.length > 0) {
                    // v0.4.2: the limit is a true global Top-K — slice first, then
                    // group by project for rendering (never per-project × limit).
                    const pending = ranked.filter((result) => allowed(result.projectPath) && !renderedIds.has(result.entry.id));
                    const top = pending.slice(0, Math.max(0, limit - totalShown));
                    let shown = 0;
                    let lastPath;
                    for (const result of top) {
                        if (result.projectPath !== lastPath) {
                            if (!budget.add(['### ' + projectTitle(result.projectPath), copy.path + ': ' + result.projectPath].join('\n')))
                                break;
                            lastPath = result.projectPath;
                        }
                        if (!budget.add(renderEntry(result.entry)))
                            break;
                        shown++;
                    }
                    if (pending.length > shown)
                        budget.add(clippedNote(pending.length + totalShown, shown + totalShown, language));
                }
                else {
                    const projects = store.listProjects().filter(project => allowed(project.path)).map((project) => ({
                        project,
                        matched: store.entries(project.path).filter((entry) => !renderedIds.has(entry.id) && filterEntry(entry)),
                    }));
                    const pending = projects.reduce((sum, item) => sum + item.matched.length, 0);
                    let shown = 0;
                    for (const { project, matched } of projects) {
                        if (matched.length === 0)
                            continue;
                        const remaining = Math.max(0, limit - totalShown - shown);
                        const entries = matched.slice(-Math.min(remaining, READ_GLOBAL_MAX_ENTRIES_PER_PROJECT));
                        if (remaining === 0)
                            continue;
                        if (!budget.add(['### ' + (project.title || projectTitle(project.path)), copy.path + ': ' + project.path + '  ' + copy.updated + ': ' + formatTime(project.updatedAt)].join('\n')))
                            break;
                        for (const entry of entries) {
                            if (!budget.add(renderEntry(entry)))
                                break;
                            shown++;
                        }
                    }
                    if (pending > shown)
                        budget.add(clippedNote(pending + totalShown, shown + totalShown, language));
                    if (budget.text === '')
                        budget.add(copy.globalEmpty);
                }
            }
            const text = budget.text;
            if (budget.clipped) {
                return { text: text + '\n\n' + copy.outputClipped(READ_OUTPUT_MAX_CHARS) };
            }
            return { text };
        },
    });
}
