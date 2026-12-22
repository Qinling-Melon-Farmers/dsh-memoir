import { useState } from 'react'
import { MemoirApiError, type MemoirApi, type WireEntry, type WireHealth } from './api.js'

export function HealthPanel({ api, cwd, t, openSource, onChanged }: {
  api: MemoirApi; cwd: string; t: (key: string) => string
  openSource?: (sessionId: string, turnId?: number) => void; onChanged: () => void
}) {
  const [result, setResult] = useState<WireHealth | null>(null)
  const [ignored, setIgnored] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [content, setContent] = useState('')
  const run = async (conflict = false) => {
    setBusy(true)
    setError(conflict ? t('health.conflict') : '')
    setResult(null)
    setEditing(null)
    try { setResult(await api.health(cwd)); setIgnored([]) }
    catch (e) { setError(`${t('health.failed')}: ${e instanceof Error ? e.message : String(e)}`) }
    finally { setBusy(false) }
  }
  const write = async (entry: WireEntry & { revision: string }, patch: { content?: string; status?: 'archived'; supersedes?: string[]; targetRevisions?: Record<string, string> }) => {
    if (!entry.revision || (patch.targetRevisions && Object.values(patch.targetRevisions).some(value => !value))) { setError(t('health.failed')); return }
    if (!window.confirm(t('health.confirm'))) return
    setBusy(true); setError('')
    try {
      await api.update({ path: cwd, id: entry.id, expectedRevision: entry.revision, ...patch })
      onChanged()
      await run()
    } catch (e) {
      if (e instanceof MemoirApiError && e.status === 409) { onChanged(); await run(true) }
      else setError(`${t('update.failed')}: ${e instanceof Error ? e.message : String(e)}`)
    } finally { setBusy(false) }
  }
  const card = (entry: WireEntry & { revision: string }, other?: WireEntry & { revision: string }) => {
    const source = entry.source ?? (entry.sessionId ? { sessionId: entry.sessionId } : undefined)
    return <div className="memoir-entry" key={entry.id}>
      <strong>{entry.title || entry.id}</strong><div>{entry.content}</div>
      <div className="memoir-entry-meta">{entry.id} · {new Date(entry.time).toLocaleString()} · {source?.sessionId || t('health.noSource')}{source?.turnId !== undefined ? ` / ${source.turnId}` : ''}</div>
      {source?.sessionId && openSource ? <button type="button" className="memoir-iconbtn" onClick={() => openSource(source.sessionId!, source.turnId)}>{t('source.open')}</button> : null}
      <div className="memoir-entry-actions">
        <button type="button" className="memoir-iconbtn" disabled={busy} onClick={() => { setEditing(entry.id); setContent(entry.content) }}>{t('lifecycle.edit')}</button>
        <button type="button" className="memoir-iconbtn" disabled={busy} onClick={() => void write(entry, { status: 'archived' })}>{t('lifecycle.archive')}</button>
        {other && other.id !== entry.id ? <button type="button" className="memoir-iconbtn" disabled={busy} onClick={() => void write(entry, { supersedes: [...new Set([...(entry.supersedes ?? []), other.id])], targetRevisions: { [other.id]: other.revision } })}>{t('health.keepReplace')}</button> : null}
      </div>
      {editing === entry.id ? <div className="memoir-form"><label>{t('form.content')}<textarea value={content} onChange={e => setContent(e.target.value)} /></label><button type="button" disabled={busy || !content.trim()} onClick={() => void write(entry, { content: content.trim() })}>{t('lifecycle.save')}</button><button type="button" onClick={() => setEditing(null)}>{t('toolbar.cancel')}</button></div> : null}
    </div>
  }
  return <div className="memoir-surface-scroll" data-dsh-part="health"><div className="memoir-surface-card">
    <h3>{t('health.title')}</h3><p>{t('health.description')}</p>
    <button type="button" className="memoir-primary" disabled={busy || !cwd} onClick={() => void run()}>{t('health.run')}</button>
    {!cwd ? <p>{t('empty.workspace')}</p> : null}{error ? <p role="alert">{error}</p> : null}
    {result && result.items.length === 0 ? <p>{t('health.empty')}</p> : null}
    {result?.items.map((item, index) => {
      if (ignored.includes(index)) return null
      const entry = result.entries.find(e => e.id === item.id)
      const other = result.entries.find(e => e.id === item.otherId)
      return <div className="memoir-similarity-candidate" key={`${item.id}:${item.otherId ?? ''}:${index}`}>
        <h4>{t(item.kind === 'conflict' ? 'health.kind.conflict' : `health.${item.kind}`)}{item.kind !== 'stale' && ' · ' + Math.round(item.score * 100) + '%'}</h4>
        <p>{t('health.advice')}</p><div>{item.reasons.map(reason => <span className="memoir-chip" key={reason}>{t(`similarity.reason.${reason}`)}</span>)}</div>
        {entry ? card(entry, other) : <p>{item.id}</p>}{other ? card(other, entry) : item.otherId ? <p>{item.otherId}</p> : null}
        <button type="button" className="memoir-iconbtn" disabled={busy} onClick={() => setIgnored([...ignored, index])}>{t('health.ignore')}</button>
      </div>
    })}
  </div></div>
}
