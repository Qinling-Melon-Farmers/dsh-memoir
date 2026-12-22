/**
 * dsh-memoir — host half.
 *
 * 把「一个会话做了什么 / 踩了什么坑 / 下一步怎么走」沉淀为项目持久化记忆，
 * 并作为未来 AGENTS 的行动指南：
 *   - 人类可读投影：<工作区>/PROJECT_MEMORY.md（可随 git 提交，不整份注入）
 *   - 全局索引：~/.dsh/dsh-memoir.json（结构化源数据，跨项目检索）
 *   - 面板 API：/api/dsh-memoir/*（浏览器「记忆」面板读写 + diagnostics）
 *   - 自动收尾：有实际工作的 turn 结束后，用 followup 排入独立归纳回合
 *
 * v0.4.0 cache-aware injection:
 *   - system prompt 只注入 selector 选出的 Hot Memory（token 预算），
 *     不再注入完整 markdown；
 *   - 每个 session 的注入文本由 MemorySnapshotManager 冻结一次，
 *     同一 session 后续 assembly 复用同一 snapshot（prompt 前缀稳定，
 *     最大化 prompt-prefix cache 命中）；新 session 才重建。
 *
 * 提供的 agent 工具：
 *   - memoir_record(section, title?, content, resolution?)  预检并记录一条记忆
 *   - memoir_update(id, patch)  编辑条目并更新生命周期
 *   - memoir_read(scope?, section?, query?, limit?, detail?)  读取记忆
 */

import type { Context } from '@deepseek-ai/cordis'
// Type-only: pulls the Context merges for tools/systemPrompt/webServer and the
// agent Events map (agent/turn-stopping).
import type {} from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-host-webserver'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-session-projection'
import type { Session } from '@deepseek-ai/dsh-session'
import { ScopeStore } from './scopes.js'
import type { MemoryToolHooks } from './tools.js'
import { resolveMemorySource } from './tools.js'
import { registerActivity } from './activity.js'
import { MemoirStore, projectKey } from './store.js'
import { memoirReadTool, memoirRecordTool, memoirUpdateTool } from './tools.js'
import { makeRoutes } from './routes.js'
import { installAutoDistill, DistillDiagnostics } from './autodistill.js'
import type { AutoDistillWire, TurnStoppingPayload } from './autodistill.js'
import { MemorySnapshotManager, sessionKeyOf } from './snapshot.js'
import { MemorySnapshotStore } from './snapshot-store.js'
import { DEFAULT_MEMORY_BUDGET, selectHotMemory } from './selector.js'
import type { MemoryBudget } from './selector.js'
import { RetrievalEngine } from './retrieval.js'
import { MemoirSettingsStore, defaultSettingsPath } from './settings.js'
import { DEFAULT_MEMOIR_LANGUAGE, hostCopy, resolveMemoirLanguage } from './i18n.js'
import type { MemoirLanguage } from './i18n.js'

/** Stable cordis plugin name. */
export const name = 'memoir'

/** Services required before the memory surfaces can mount. */
export const inject = ['tools', 'systemPrompt', 'webServer', 'sessionProjections']

/** Order of the announcement section within the tool-guidance band. */
const SECTION_ORDER = 150

/** Plugin config (validated softly at apply; defaults apply when absent). */
export interface Config {
  /** Master switch for the plugin (tools, routes, prompt section). */
  enabled?: boolean
  /** Language for agent-facing prompts, tools, results, and errors. */
  language?: MemoirLanguage
  /** When true (default), a system-prompt section announces the plugin. */
  announceToAgent?: boolean
  /** When true (default), turns with real work are auto-distilled at turn end. */
  autoDistill?: boolean
  /** Remind after every N eligible worked turns per agent (default 1, minimum 1). */
  autoDistillEvery?: number
  /** Minimum minutes between successful reminders per agent (default 0). */
  autoDistillCooldownMin?: number
  /** Minimum tool calls required on the triggering turn (default 1, minimum 1). */
  autoDistillMinTools?: number
  // v0.4 — cache-aware injection
  /** Hot-memory soft target tokens (default 900). */
  hotMemoryTokens?: number
  /** Hot-memory hard ceiling tokens (default 1200). */
  hotMemoryMaxTokens?: number
  /** memoir_read default result count (default 8). */
  readDefaultLimit?: number
  /** memoir_read maximum result count (default 30). */
  readMaxLimit?: number
  /** Resident snapshot LRU cap (default 128); durable records are not evicted. */
  sessionSnapshotMax?: number
  // v0.4.1 — ranked recall
  /** memoir_read ranked-query LRU cache size (default 128). */
  queryCacheSize?: number
  /** @internal Alternate memory-store path for embedded hosts and tests. */
  storePath?: string
  /** @internal Alternate Web-settings path for embedded hosts and tests. */
  settingsPath?: string
}

const DEFAULT_ENABLED = true
const DEFAULT_ANNOUNCE = true
const DEFAULT_AUTO_DISTILL = true
const DEFAULT_AUTO_DISTILL_EVERY = 1
const DEFAULT_AUTO_DISTILL_COOLDOWN_MIN = 0
const DEFAULT_AUTO_DISTILL_MIN_TOOLS = 1

/** Model-facing announcement: minimal by design (roadmap §2.6) — parameter
 *  details live in the tool schemas, not in every prompt. */
export function memoirGuidance(language: MemoirLanguage = DEFAULT_MEMOIR_LANGUAGE): string {
  return hostCopy(language).guidance
}

export const MEMOIR_GUIDANCE = memoirGuidance()

/** The injected-memory heading (kept stable across versions). */
export function memoirSectionHeading(language: MemoirLanguage = DEFAULT_MEMOIR_LANGUAGE): string {
  return hostCopy(language).sectionHeading
}

export const MEMOIR_SECTION_HEADING = memoirSectionHeading()

/** Resolved runtime switches (schema defaults applied). */
export interface ResolvedConfig {
  enabled: boolean
  language: MemoirLanguage
  announceToAgent: boolean
  autoDistill: boolean
  autoDistillEvery: number
  autoDistillCooldownMin: number
  autoDistillMinTools: number
  budget: MemoryBudget
  readDefaultLimit: number
  readMaxLimit: number
  sessionSnapshotMax: number
  queryCacheSize: number
}

function resolveConfig(config: Config | undefined): ResolvedConfig {
  const target = Math.max(1, Math.floor(config?.hotMemoryTokens ?? DEFAULT_MEMORY_BUDGET.targetTokens))
  const hardMax = Math.max(target, Math.floor(config?.hotMemoryMaxTokens ?? DEFAULT_MEMORY_BUDGET.hardMaxTokens))
  const readDefaultLimit = Math.max(1, Math.floor(config?.readDefaultLimit ?? 8))
  const readMaxLimit = Math.max(readDefaultLimit, Math.floor(config?.readMaxLimit ?? 30))
  const integerAtLeast = (value: number | undefined, fallback: number, minimum: number): number =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(minimum, Math.floor(value)) : fallback
  const numberAtLeast = (value: number | undefined, fallback: number, minimum: number): number =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(minimum, value) : fallback
  return {
    enabled: config?.enabled ?? DEFAULT_ENABLED,
    language: resolveMemoirLanguage(config?.language),
    announceToAgent: config?.announceToAgent ?? DEFAULT_ANNOUNCE,
    autoDistill: config?.autoDistill ?? DEFAULT_AUTO_DISTILL,
    autoDistillEvery: integerAtLeast(config?.autoDistillEvery, DEFAULT_AUTO_DISTILL_EVERY, 1),
    autoDistillCooldownMin: numberAtLeast(config?.autoDistillCooldownMin, DEFAULT_AUTO_DISTILL_COOLDOWN_MIN, 0),
    autoDistillMinTools: integerAtLeast(config?.autoDistillMinTools, DEFAULT_AUTO_DISTILL_MIN_TOOLS, 1),
    budget: { targetTokens: target, hardMaxTokens: hardMax },
    readDefaultLimit,
    readMaxLimit,
    sessionSnapshotMax: Math.max(1, Math.floor(config?.sessionSnapshotMax ?? 128)),
    queryCacheSize: Math.max(1, Math.floor(config?.queryCacheSize ?? 128)),
  }
}

/**
 * Per-assembly prompt section text: minimal guidance plus the session's
 * frozen hot-memory snapshot. Pure — exported for tests.
 *
 * Freezing rules (roadmap §1.2 A / §2.2): the FIRST assembly of a session
 * builds the hot memory under the token budget and the manager freezes it;
 * later assemblies — even after memoir_record changed the store — return the
 * same text, keeping the prompt prefix stable. New sessions rebuild.
 *
 * @param store - the structured memory store.
 * @param context - the system-prompt assemble context (may carry `agent`).
 * @param manager - optional snapshot manager (no freezing when absent).
 * @param budget - token budget (defaults to DEFAULT_MEMORY_BUDGET).
 */
export function memoirSectionText(
  store: MemoirStore,
  context: {
    agent?: {
      id?: string
      session?: { id?: string; header?: { cwd?: string } }
    }
  },
  manager?: MemorySnapshotManager,
  budget: MemoryBudget = DEFAULT_MEMORY_BUDGET,
  language: MemoirLanguage = DEFAULT_MEMOIR_LANGUAGE,
): string {
  const guidance = memoirGuidance(language)
  const heading = memoirSectionHeading(language)
  const cwd = context?.agent?.session?.header?.cwd
  if (typeof cwd !== 'string' || cwd === '') return guidance
  const build = (): { storeRevision: number; text: string } => {
    const entries = store.entries(cwd)
    const hot = selectHotMemory(entries, budget, Date.now(), language)
    if (hot.selected.length === 0) {
      return { storeRevision: store.currentRevision(), text: guidance }
    }
    return {
      storeRevision: store.currentRevision(),
      text: guidance + '\n\n' + heading + '\n' + hot.text,
    }
  }
  const key = sessionKeyOf(context)
  if (key === undefined || manager === undefined) return build().text
  return manager.getOrCreate(key, build).text
}

/** Bridge the cordis context onto the autodistill wire contract. */
function autoDistillWire(ctx: Context): AutoDistillWire {
  return {
    on: (name, listener: (payload: TurnStoppingPayload) => void) => ctx.on(name, listener),
    onDisposed: (listener) => ctx.on('agent/disposed', ({ agent }) => listener(agent.id)),
  }
}

/**
 * Mount the memory tools, the panel routes, the auto-distill listener, and
 * the per-project announcement.
 * @param ctx - host plugin context carrying tools/systemPrompt/webServer.
 * @param config - resolved plugin config (defaults apply when absent).
 */
export async function apply(ctx: Context, config?: Config): Promise<void> {
  const value = resolveConfig(config)
  if (!value.enabled) return
  const distillDiagnostics = new DistillDiagnostics()
  const activity = await registerActivity(ctx.sessionProjections)
  // Live commit truth also covers nested PTC writes and a JSON commit followed
  // by Markdown failure. No foreign event is appended to the host's log.
  // Only successful direct results have durable metadata; after a cold restart
  // an outcome without that metadata is unknown, never inferred from a call.
  const committedTurns = new WeakMap<Session, number>()
  const activityOf = (session: Session) => {
    const state = activity.stateOf(session)
    return state !== undefined && committedTurns.get(session) === state.turn ? { ...state, recorded: true } : state
  }
  const scopes = new ScopeStore(config?.settingsPath ?? defaultSettingsPath())
  const memoryHooks: MemoryToolHooks = {
    projectFilter: () => scopes.projectFilter(),
    assertAllowed: exec => {
      if (!scopes.policy(exec?.agent).enabled) throw new Error({
        zh: '当前项目或会话已停用记忆。', en: 'Memory is disabled for this project or session.',
        de: 'Der Speicher ist für dieses Projekt oder diese Sitzung deaktiviert.',
        ru: 'Память отключена для этого проекта или сеанса.',
      }[liveSettings.get().settings.language])
    },
    activity: (exec) => exec.agent === undefined ? undefined : activityOf(exec.agent.session),
    written: (exec) => {
      distillDiagnostics.write('persisted')
      // A store commit must never be turned into a retryable tool failure if
      // diagnostics/live commit tracking subsequently fails.
      try {
        const state = memoryHooks.activity(exec)
        if (state?.reminded) distillDiagnostics.write('afterReminder')
        // The entry links to the originating work, but its receipt belongs to
        // the executing wrap-up turn so live activity counts this save.
        const turn = resolveMemorySource(exec, memoryHooks)?.turnId === undefined ? undefined : state?.turn
        if (turn === undefined || exec.agent === undefined) { distillDiagnostics.write('receiptFailed'); return }
        committedTurns.set(exec.agent.session, turn)
      } catch { distillDiagnostics.write('receiptFailed') }
    },
  }
  ctx.effect(() => {
    const seen = new Set<symbol>()
    const dispose = ctx.on('tools/result', (exec, result) => {
      if (exec.name !== 'memoir_record' && exec.name !== 'memoir_update') return
      if (seen.has(exec.token)) return
      seen.add(exec.token)
      if (seen.size > 4096) seen.delete(seen.values().next().value!)
      if (result.isError) {
        const code = result.error.info?.code
        distillDiagnostics.write(code === 'ABORTED' || code === 'ABORTED_BEFORE_DISPATCH' ? 'canceled' : 'failed')
      } else if (typeof result.value === 'object' && result.value !== null && !Array.isArray(result.value) && result.value.action === 'needs-resolution') {
        distillDiagnostics.write('needsResolution')
      }
    })
    return () => { dispose(); seen.clear() }
  }, 'dsh-memoir: final write outcomes')

  const liveSettings = new MemoirSettingsStore({
    language: value.language,
    announceToAgent: value.announceToAgent,
    autoDistill: value.autoDistill,
    autoDistillEvery: value.autoDistillEvery,
    autoDistillCooldownMin: value.autoDistillCooldownMin,
    autoDistillMinTools: value.autoDistillMinTools,
    hotMemoryTokens: value.budget.targetTokens,
    hotMemoryMaxTokens: value.budget.hardMaxTokens,
    readDefaultLimit: value.readDefaultLimit,
    readMaxLimit: value.readMaxLimit,
    sessionSnapshotMax: value.sessionSnapshotMax,
    queryCacheSize: value.queryCacheSize,
  }, config?.settingsPath)
  const store = new MemoirStore(config?.storePath, {
    language: () => liveSettings.get().settings.language,
  })
  const initialLive = liveSettings.get().settings
  const snapshotStore = new MemorySnapshotStore({
    storePath: store.path,
    settingsPath: config?.settingsPath ?? defaultSettingsPath(),
    language: () => liveSettings.get().settings.language,
    warning: (code) => console.warn(`dsh-memoir: 快照仅保留进程内 / snapshot persistence degraded (${code}); see Memory Diagnostics`),
  })
  const snapshotManager = new MemorySnapshotManager({ max: initialLive.sessionSnapshotMax, persistence: snapshotStore })
  const retrieval = new RetrievalEngine(store, { cacheSize: initialLive.queryCacheSize })

  // Workspaces seen through system-prompt assemblies / panel requests: the
  // write-authorization guard allows only these (plus existing store
  // projects) — a browser-supplied absolute path is not authorization.
  const seenSessions = new Map<string, string>()
  const sessionMatches = async (id: string, cwd: string) => {
    const sessions = ctx.get?.('sessions') as { get?(id: string): Session | undefined } | undefined
    const active = sessions?.get?.(id)?.header.cwd
    if (active) return projectKey(active) === projectKey(cwd)
    if (seenSessions.has(id)) return seenSessions.get(id) === projectKey(cwd)
    // A cold conversation may be opened in Settings before its first prompt.
    // stat reads only trusted host metadata without acquiring a write lease.
    try {
      const persistence = ctx.get?.('sessionPersistence') as { stat?(id: string): Promise<{ header: { cwd?: string } } | undefined> } | undefined
      const stored = (await persistence?.stat?.(id))?.header.cwd
      return !!stored && projectKey(stored) === projectKey(cwd)
    } catch { return false }
  }
  const recentWorkspaces = new Set<string>()
  const touchWorkspace = (path: string): void => {
    if (typeof path === 'string' && path !== '') recentWorkspaces.add(projectKey(path))
  }

  ctx.effect(() => {
    let language = liveSettings.get().settings.language
    let disposers: Array<() => void> = []
    const register = (): void => {
      for (const dispose of disposers) dispose()
      const languageSource = () => liveSettings.get().settings.language
      const tools = [
        memoirRecordTool(store, retrieval, languageSource, memoryHooks),
        memoirUpdateTool(store, languageSource, memoryHooks),
        memoirReadTool(store, () => {
        const current = liveSettings.get().settings
        return { defaultLimit: current.readDefaultLimit, maxLimit: current.readMaxLimit }
        }, retrieval, languageSource, memoryHooks),
      ]
      disposers = tools.map((tool) => ctx.tools.register(tool))
    }
    register()
    const unsubscribe = liveSettings.subscribe(({ settings }) => {
      if (settings.language === language) return
      language = settings.language
      register()
    })
    return () => {
      unsubscribe()
      for (const dispose of disposers) dispose()
    }
  }, 'dsh-memoir: tools')

  ctx.effect(() => {
    const diagnostics = (path?: string) => {
      const current = liveSettings.get().settings
      const budget = { targetTokens: current.hotMemoryTokens, hardMaxTokens: current.hotMemoryMaxTokens }
      const entries = typeof path === 'string' && path !== '' ? store.entries(path) : []
      const hot = entries.length === 0 ? null : selectHotMemory(entries, budget, Date.now(), current.language)
      const stats = store.stats()
      const latest = snapshotManager.latest()
      return {
        storeRevision: stats.revision,
        autoDistill: distillDiagnostics.snapshot(),
        maintenance: { ...store.maintenance, reminders: distillDiagnostics.snapshot().counts.queued ?? 0,
          distilled: distillDiagnostics.snapshot().writes.afterReminder },
        snapshotEpoch: stats.epoch,
        cache: stats,
        snapshotCount: snapshotManager.size,
        snapshotPersistence: snapshotStore.diagnostics(),
        snapshotMax: snapshotManager.cap,
        hotMemory: hot === null ? null : {
          selected: hot.selected.length,
          total: hot.total,
          estimatedTokens: hot.estimatedTokens,
        },
        retrieval: retrieval.diagnostics(),
        snapshot: latest === undefined ? null : {
          hash: latest.hash,
          createdAt: latest.createdAt,
          storeRevision: latest.storeRevision,
        },
        config: {
          language: current.language,
          announceToAgent: current.announceToAgent,
          autoDistill: current.autoDistill,
          autoDistillEvery: current.autoDistillEvery,
          autoDistillCooldownMin: current.autoDistillCooldownMin,
          autoDistillMinTools: current.autoDistillMinTools,
          hotMemoryTokens: current.hotMemoryTokens,
          hotMemoryMaxTokens: current.hotMemoryMaxTokens,
          readDefaultLimit: current.readDefaultLimit,
          readMaxLimit: current.readMaxLimit,
          sessionSnapshotMax: current.sessionSnapshotMax,
          queryCacheSize: current.queryCacheSize,
        },
      }
    }
    const hotMemoryPreview = (path: string) => {
      if (typeof path !== 'string' || path === '') return null
      const entries = store.entries(path)
      if (entries.length === 0) return null
      const current = liveSettings.get().settings
      const hot = selectHotMemory(entries, {
        targetTokens: current.hotMemoryTokens,
        hardMaxTokens: current.hotMemoryMaxTokens,
      }, Date.now(), current.language)
      return {
        text: hot.text,
        selected: hot.selected,
        total: hot.total,
        estimatedTokens: hot.estimatedTokens,
      }
    }
    const allowedWorkspace = (path: string): boolean =>
      recentWorkspaces.has(projectKey(path)) || store.project(path) !== undefined
    const disposers = makeRoutes(store, diagnostics, retrieval, hotMemoryPreview, allowedWorkspace, undefined, liveSettings, scopes, sessionMatches).map((route) => ctx.webServer.register(route))
    return () => {
      for (const dispose of disposers) dispose()
    }
  }, 'dsh-memoir: routes')

  ctx.effect(
    () => installAutoDistill(autoDistillWire(ctx), {
      diagnostics: distillDiagnostics,
      // The Cordis event contract supplies a real Session, not a history array.
      activity: (agent) => activityOf(agent.session as Session),
      enabled: agent => {
        const policy = scopes.policy(agent)
        return policy.enabled && (policy.overrides.autoDistill ?? liveSettings.get().settings.autoDistill)
      },
      policy: agent => {
        const current = { ...liveSettings.get().settings, ...scopes.policy(agent).overrides }
        return {
          every: current.autoDistillEvery,
          cooldownMin: current.autoDistillCooldownMin,
          minTools: current.autoDistillMinTools,
        }
      },
      language: () => liveSettings.get().settings.language,
    }),
    'dsh-memoir: auto-distill',
  )

  ctx.effect(() => {
    let language = initialLive.language
    return liveSettings.subscribe(({ settings }) => {
      if (settings.language !== language) {
        language = settings.language
        snapshotManager.clear()
        store.refreshProjectFiles(scopes.projectFilter())
      }
    snapshotManager.resize(settings.sessionSnapshotMax)
    retrieval.resizeCache(settings.queryCacheSize)
    })
  }, 'dsh-memoir: live settings effects')

  ctx.effect(() => ctx.systemPrompt.section({
    name: 'plugin:dsh-memoir',
    order: SECTION_ORDER,
    // Memory is literal data, including {{cwd}} and legacy frozen snapshots.
    // The public SDK flag preserves text, hashes and budgets without rewriting.
    interpolate: false,
    // Always observe the trusted assembly cwd for Web write authorization.
    // When announcement is disabled, the provider returns no prompt content.
    // Hot-memory budgets are read live for each new session snapshot.
    text: (context) => {
      const cwd = context?.agent?.session?.header?.cwd
      if (typeof cwd === 'string' && cwd !== '') {
        touchWorkspace(cwd)
        const id = context.agent?.session?.id ?? context.agent?.id
        if (id) {
          seenSessions.set(id, projectKey(cwd))
          if (seenSessions.size > 2048) seenSessions.delete(seenSessions.keys().next().value!)
        }
      }
      if (!scopes.policy(context.agent).enabled) return ''
      const current = liveSettings.get().settings
      if (!current.announceToAgent) return ''
      return memoirSectionText(store, context, snapshotManager, {
        targetTokens: current.hotMemoryTokens,
        hardMaxTokens: current.hotMemoryMaxTokens,
      }, current.language)
    },
  }), 'dsh-memoir: live prompt section')
}

