/**
 * Browser-half entry for the DSH 0.2.0 client architecture.
 *
 * The alpha shell removed dsh-client-runtime and exposes additive UI through
 * domain-owned slots. Memoir therefore registers as a native Conversation
 * view and a native Settings section. No CSS-module selector or DOM takeover
 * is used for mounting; the host remains the sole owner of layout and view
 * navigation.
 */

import type { Context } from '@deepseek-ai/cordis'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ConvViewProps } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { UseSessions } from '@deepseek-ai/dsh-client-ui-session/client'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import { useEffect } from 'react'
import { MemoirApi } from './api.js'
import { makeT } from './i18n.js'
import { MemoirPanel } from './panel.jsx'
import { mountPanelStyles } from './styles.js'
import { mainWorkspaceCwd, mainSessionId } from './native-navigation.js'
import { watchSidebar } from './sidebar.js'
import { watchPluginSettings } from './plugin-settings.js'
import { createPluginUpdates, UpdateContext } from './updates.js'

type NativeGlobalProps = { useSessions: UseSessions }
type NativeSettingsSectionProps = PropsRuntime<'settings.section'> & NativeGlobalProps

/** Required alpha services; package.json injects the packages that provide them. */
export const inject = ['uiWorkspace', 'slots']

function MemoirMainView({ useSessions, api, ctx, t }: NativeGlobalProps & { api: MemoirApi; ctx: Context; t: (key: string) => string }) {
  const cwd = useSessions(mainWorkspaceCwd)
  const sessionId = useSessions(mainSessionId)
  return <div className="memoir-native-view" data-dsh-plugin="memoir" data-dsh-part="main-view">
    <MemoirPanel sessionId={sessionId} key={cwd} api={api} cwd={cwd} t={t} announceOnOpen openSource={id => ctx.uiWorkspace.openSession(id as SessionId)} />
  </div>
}

function MemoirMainIcon({ size = 20 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15" /></svg>
}

/** Native per-session Conversation view. */
function ConversationMemoirView({
  api,
  ctx,
  t,
  sessionId,
  useSessions,
  viewRequest,
  completeViewRequest,
}: ConvViewProps & NativeGlobalProps & {
  api: MemoirApi
  ctx: Context
  t: (key: string) => string
}) {
  const cwd = useSessions((snapshot: SessionListState) => snapshot.byId[sessionId]?.cwd ?? '')

  // A future native deep-link may select Memoir with an opaque focus token.
  // The current panel has no focus-addressed rows, so acknowledge it once to
  // avoid retaining a stale one-shot request in the Conversation store.
  useEffect(() => {
    if (viewRequest?.view === 'memoir') completeViewRequest()
  }, [viewRequest, completeViewRequest])

  return (
    <div
      className="memoir-native-view"
      data-dsh-plugin="memoir"
      data-dsh-part="conversation-view"
      data-conversation-composer-overlay=""
    >
      <MemoirPanel
        api={api}
        cwd={cwd}
        sessionId={sessionId}
        t={t}
        announceOnOpen
        openSource={(sourceSessionId) => {
          // Session navigation has a stable public contract. Do not fabricate
          // an empty entity focus: alpha.3 accepts typed entities only.
          // The shell owns the selected tab of an already-open session.
          ctx.uiWorkspace.openSession(sourceSessionId as SessionId)
        }}
      />
    </div>
  )
}

/** Root-scoped Settings page; it also preserves global-memory access with no session selected. */
function SettingsMemoirSection({
  api,
  ctx,
  t,
  close,
  useSessions,
}: NativeSettingsSectionProps & {
  api: MemoirApi
  ctx: Context
  t: (key: string) => string
}) {
  const cwd = useSessions(mainWorkspaceCwd)
  const sessionId = useSessions(mainSessionId)
  return (
    <div className="memoir-settings-section" data-dsh-plugin="memoir" data-dsh-part="settings-section">
      <MemoirPanel
        api={api}
        cwd={cwd}
        sessionId={sessionId}
        t={t}
        onClose={close}
        openSource={(sourceSessionId) => {
          close()
          ctx.uiWorkspace.openSession(sourceSessionId as SessionId)
        }}
      />
    </div>
  )
}

/**
 * Register the native alpha surfaces.
 * @param rawCtx - DSH alpha client root context.
 */
export function apply(rawCtx: Context): void {
  const ctx = rawCtx
  const api = new MemoirApi()
  const t = makeT(document)
  const updates = createPluginUpdates(ctx)

  ctx.effect(() => mountPanelStyles(), 'dsh-memoir: native alpha styles')
  ctx.effect(() => watchSidebar(ctx, api, t, updates), 'dsh-memoir: optional sidebar')
  ctx.effect(() => watchPluginSettings(ctx, api, t, updates), 'dsh-memoir: optional plugin settings')
  ctx.effect(() => {
    let disposers: Array<() => void> = []
    const register = (): void => {
      for (const dispose of disposers.splice(0)) dispose()
      disposers = [
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'memoir' }, props => <UpdateContext.Provider value={updates}><MemoirMainView {...props} api={api} ctx={ctx} t={t} /></UpdateContext.Provider>)),
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: 'memoir', order: 20, label: () => t('entry.label') }, MemoirMainIcon)),
        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: 'memoir',
          order: 20,
          label: () => t('entry.label'),
        }, props => <UpdateContext.Provider value={updates}><ConversationMemoirView {...props} api={api} ctx={ctx} t={t} /></UpdateContext.Provider>)),
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'memoir',
          order: 25,
          label: () => t('entry.label'),
        }, props => <UpdateContext.Provider value={updates}><SettingsMemoirSection {...props} api={api} ctx={ctx} t={t} /></UpdateContext.Provider>)),
      ]
    }

    register()
    // Memoir owns a tiny bilingual dictionary rather than importing the
    // unpublished alpha locale package. Re-registering bumps both native
    // rosters so their labels switch with the shell language immediately.
    const observer = new MutationObserver(register)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
    return () => {
      observer.disconnect()
      for (const dispose of disposers.splice(0)) dispose()
    }
  }, 'dsh-memoir: native alpha slots')
}
