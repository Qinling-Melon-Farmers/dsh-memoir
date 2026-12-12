import { useEffect, useState } from 'react'
import type { DistillKey, MemoirApi, WireMemoirSettings, WireScope } from './api.js'

const fields: DistillKey[] = ['autoDistill', 'autoDistillEvery', 'autoDistillCooldownMin', 'autoDistillMinTools']

export function ScopeSettings({ api, cwd, sessionId, t }: {
  api: MemoirApi; cwd: string; sessionId: string | undefined; t: (key: string) => string
}) {
  const [scope, setScope] = useState<WireScope>()
  const [defaults, setDefaults] = useState<WireMemoirSettings>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [retry, reload] = useState(0)
  useEffect(() => {
    if (!cwd) return
    let live = true
    setScope(undefined)
    setError('')
    Promise.all([api.scope(cwd, sessionId), api.settings()]).then(([value, global]) => {
      if (live) { setScope(value); setDefaults(global.settings) }
    }).catch(() => { if (live) setError(t('scope.missing')) })
    return () => { live = false }
  }, [api, cwd, sessionId, retry])
  if (!cwd) return <p>{t('scope.hint')}</p>
  const feedback = error && <div className="memoir-error" role="alert">{error} <button className="memoir-iconbtn" type="button" onClick={() => reload(retry + 1)}>{t('settings.reload')}</button></div>
  if (!scope || !defaults) return feedback || null
  const change = (patch: Partial<WireScope>) => { setSaved(false); setScope({ ...scope, ...patch }) }
  return <form className="memoir-settings-body" onSubmit={async event => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setSaved(false)
    setError('')
    try { setScope(await api.scope(cwd, sessionId, scope)); setSaved(true) }
    catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }}>
    <strong style={{ overflowWrap: 'anywhere' }}>{t('scope.project')} · {cwd}</strong>
    <label className="memoir-settings-switch">
      <input type="checkbox" disabled={busy} checked={scope.disabled} onChange={e => change({ disabled: e.target.checked })} />
      {t('scope.disable')}
    </label>
    {scope.sessionDisabled !== null && <label className="memoir-settings-switch">
      <input type="checkbox" disabled={busy || scope.disabled} checked={scope.sessionDisabled} onChange={e => change({ sessionDisabled: e.target.checked })} />
      {t('scope.session')} · {sessionId?.slice(0, 12)}
    </label>}
    <small>{scope.disabled && t('scope.blocked')} {t('scope.boundary')}</small>
    <div className="memoir-settings-grid">
      {fields.map(key => {
        const own = scope.overrides[key] !== undefined
        const value = scope.overrides[key] ?? defaults[key]
        const label = t(key === 'autoDistill' ? 'settings.enabled' : 'settings.' + key)
        return <div className="memoir-field" key={key}>
          <strong>{label}</strong>
          <label className="memoir-settings-switch">
            <input type="checkbox" aria-label={label + ' · ' + t('scope.own')} disabled={busy || scope.disabled} checked={own} onChange={event => {
              const overrides = { ...scope.overrides }
              if (event.target.checked) Object.assign(overrides, { [key]: value })
              else delete overrides[key]
              change({ overrides })
            }} />
            {t(own ? 'scope.own' : 'scope.inherit')}
          </label>
          {key === 'autoDistill'
            ? <input aria-label={label} disabled={busy || scope.disabled || !own} type="checkbox" checked={!!value}
                onChange={e => change({ overrides: { ...scope.overrides, autoDistill: e.target.checked } })} />
            : <input aria-label={label} disabled={busy || scope.disabled || !own} type="number" required
                min={key === 'autoDistillCooldownMin' ? 0 : 1} step={key === 'autoDistillCooldownMin' ? 'any' : 1}
                value={Number.isNaN(value) ? '' : Number(value)}
                onChange={e => change({ overrides: { ...scope.overrides, [key]: e.target.valueAsNumber } })} />}
        </div>
      })}
    </div>
    {feedback}
    {saved && <span role="status">{t('scope.saved')}</span>}
    <button className="memoir-primary" type="submit" disabled={busy}>{t('scope.save')}</button>
  </form>
}
