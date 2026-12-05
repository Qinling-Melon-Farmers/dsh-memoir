/**
 * Persistent Web-panel overrides for live dsh-memoir configuration.
 *
 * cordis.patch.yml remains the source of startup defaults. Once the user
 * saves either GUI settings surface, the normalized override is stored in
 * $DSH_HOME/dsh-memoir.settings.json (defaulting to ~/.dsh) and applied
 * without a profile restart.
 * Resetting removes the override and restores the startup defaults captured
 * when the plugin mounted.
 */

import { mkdirSync, readFileSync, unlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createHash } from 'node:crypto'
import { resolveDshHome } from './dsh-home.js'
import { DEFAULT_MEMOIR_LANGUAGE, hostCopy, resolveMemoirLanguage } from './i18n.js'
import type { MemoirLanguage } from './i18n.js'
import { isMemoirLanguage } from './languages.js'
import { withFileLock, writeFileAtomic } from './store.js'

export const SETTINGS_VERSION = 3
const LEGACY_SETTINGS_VERSIONS = new Set([1, 2])

/** Every setting that v0.5.4 can change live from the GUI. */
export interface MemoirSettings {
  /** Language used in prompts, tool schemas/results, and agent-facing errors. */
  language: MemoirLanguage
  announceToAgent: boolean
  autoDistill: boolean
  autoDistillEvery: number
  autoDistillCooldownMin: number
  autoDistillMinTools: number
  hotMemoryTokens: number
  hotMemoryMaxTokens: number
  readDefaultLimit: number
  readMaxLimit: number
  sessionSnapshotMax: number
  queryCacheSize: number
}

export type MemoirSettingsPatch = Partial<MemoirSettings>

export interface MemoirSettingsSnapshot {
  settings: MemoirSettings
  source: 'profile' | 'web'
  revision?: string
}

interface MemoirSettingsFile extends MemoirSettings {
  version: number
}

/** Backwards-compatible type names retained for the v0.5.3 internal API. */
export type AutoDistillSettings = MemoirSettings
export type AutoDistillSettingsPatch = MemoirSettingsPatch
export type AutoDistillSettingsSnapshot = MemoirSettingsSnapshot

/** Built-in fallback values; profile values override these at construction. */
export const DEFAULT_MEMOIR_SETTINGS: MemoirSettings = {
  language: DEFAULT_MEMOIR_LANGUAGE,
  announceToAgent: true,
  autoDistill: true,
  autoDistillEvery: 1,
  autoDistillCooldownMin: 0,
  autoDistillMinTools: 1,
  hotMemoryTokens: 900,
  hotMemoryMaxTokens: 1200,
  readDefaultLimit: 8,
  readMaxLimit: 30,
  sessionSnapshotMax: 128,
  queryCacheSize: 128,
}

const BOOLEAN_FIELDS = ['announceToAgent', 'autoDistill'] as const
const INTEGER_FIELDS = [
  'autoDistillEvery',
  'autoDistillMinTools',
  'hotMemoryTokens',
  'hotMemoryMaxTokens',
  'readDefaultLimit',
  'readMaxLimit',
  'sessionSnapshotMax',
  'queryCacheSize',
] as const
const ALLOWED_FIELDS = ['language', ...BOOLEAN_FIELDS, ...INTEGER_FIELDS, 'autoDistillCooldownMin'] as const

/** Default settings location: $DSH_HOME/dsh-memoir.settings.json (fallback ~/.dsh). */
export function defaultSettingsPath(): string {
  return join(resolveDshHome(), 'dsh-memoir.settings.json')
}

function objectRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {}
}

/** Normalize an untrusted partial value against known-good defaults. */
export function resolveMemoirSettings(value: unknown, defaults: MemoirSettings): MemoirSettings {
  const record = objectRecord(value)
  const integer = (key: typeof INTEGER_FIELDS[number]): number =>
    Number.isSafeInteger(record[key]) && (record[key] as number) >= 1
      ? record[key] as number
      : defaults[key]
  const cooldown = typeof record.autoDistillCooldownMin === 'number'
    && Number.isFinite(record.autoDistillCooldownMin)
    && record.autoDistillCooldownMin >= 0
    ? record.autoDistillCooldownMin
    : defaults.autoDistillCooldownMin
  const target = integer('hotMemoryTokens')
  const readDefault = integer('readDefaultLimit')
  return {
    language: resolveMemoirLanguage(record.language, defaults.language),
    announceToAgent: typeof record.announceToAgent === 'boolean' ? record.announceToAgent : defaults.announceToAgent,
    autoDistill: typeof record.autoDistill === 'boolean' ? record.autoDistill : defaults.autoDistill,
    autoDistillEvery: integer('autoDistillEvery'),
    autoDistillCooldownMin: cooldown,
    autoDistillMinTools: integer('autoDistillMinTools'),
    hotMemoryTokens: target,
    hotMemoryMaxTokens: Math.max(target, integer('hotMemoryMaxTokens')),
    readDefaultLimit: readDefault,
    readMaxLimit: Math.max(readDefault, integer('readMaxLimit')),
    sessionSnapshotMax: integer('sessionSnapshotMax'),
    queryCacheSize: integer('queryCacheSize'),
  }
}

/** Strict validation for the panel API. Returns an error message when invalid. */
export function validateMemoirSettingsPatch(payload: unknown, base: MemoirSettings = DEFAULT_MEMOIR_SETTINGS): string | undefined {
  const copy = hostCopy(base.language).validation
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return copy.settingsObject
  const record = payload as Record<string, unknown>
  const keys = Object.keys(record)
  if (keys.length === 0) return copy.settingRequired
  const unknown = keys.find((key) => !ALLOWED_FIELDS.includes(key as never))
  if (unknown !== undefined) return copy.unknownSetting(unknown)
  if ('language' in record && !isMemoirLanguage(record.language)) return copy.language
  for (const key of BOOLEAN_FIELDS) {
    if (key in record && typeof record[key] !== 'boolean') return copy.booleanSetting(key)
  }
  for (const key of INTEGER_FIELDS) {
    if (key in record && (!Number.isSafeInteger(record[key]) || (record[key] as number) < 1)) {
      return copy.integerSetting(key)
    }
  }
  if ('autoDistillCooldownMin' in record && (
    typeof record.autoDistillCooldownMin !== 'number'
    || !Number.isFinite(record.autoDistillCooldownMin)
    || record.autoDistillCooldownMin < 0
  )) {
    return copy.cooldown
  }
  const merged = { ...base, ...record } as MemoirSettings
  if (merged.hotMemoryMaxTokens < merged.hotMemoryTokens) {
    return copy.hotMax
  }
  if (merged.readMaxLimit < merged.readDefaultLimit) {
    return copy.readMax
  }
  return undefined
}

/** v0.5.3 compatibility aliases for callers that imported the old names. */
export const resolveAutoDistillSettings = resolveMemoirSettings
export const validateAutoDistillSettingsPatch = validateMemoirSettingsPatch

/** In-process live settings state with an atomic JSON persistence boundary. */
export class MemoirSettingsStore {
  private readonly path: string
  private readonly defaults: MemoirSettings
  private value: MemoirSettings
  private persisted = false
  private revision = 'profile'
  private readonly listeners = new Set<(snapshot: MemoirSettingsSnapshot) => void>()

  constructor(defaults: MemoirSettings, path = defaultSettingsPath()) {
    this.path = path
    this.defaults = resolveMemoirSettings(defaults, DEFAULT_MEMOIR_SETTINGS)
    this.value = { ...this.defaults }
    this.refresh()
  }

  get(): MemoirSettingsSnapshot {
    this.refresh()
    return this.snapshot()
  }

  private snapshot(): MemoirSettingsSnapshot {
    return {
      settings: { ...this.value },
      source: this.persisted ? 'web' : 'profile',
      revision: this.revision,
    }
  }

  subscribe(listener: (snapshot: MemoirSettingsSnapshot) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  update(patch: MemoirSettingsPatch, expectedRevision?: string): MemoirSettingsSnapshot {
    return this.mutate(expectedRevision, () => {
      const validation = validateMemoirSettingsPatch(patch, this.value)
      if (validation !== undefined) throw new TypeError(validation)
      this.save(resolveMemoirSettings({ ...this.value, ...patch }, this.defaults))
    })
  }

  reset(expectedRevision?: string): MemoirSettingsSnapshot {
    return this.mutate(expectedRevision, () => {
      try { unlinkSync(this.path) } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
    })
  }

  private mutate(expectedRevision: string | undefined, action: () => void): MemoirSettingsSnapshot {
    mkdirSync(dirname(this.path), { recursive: true })
    const before = this.revision
    try {
      return withFileLock(this.path + '.lock', () => {
        this.refresh(true, false)
        if (expectedRevision !== undefined && expectedRevision !== this.revision) {
          throw new SettingsConflictError(this.value.language)
        }
        action()
        this.refresh(true, false)
        return this.snapshot()
      })
    } finally {
      if (before !== this.revision) this.emit()
    }
  }

  private emit(): MemoirSettingsSnapshot {
    const snapshot = this.snapshot()
    for (const listener of [...this.listeners]) listener(snapshot)
    return snapshot
  }

  private refresh(strict = false, notify = true): void {
    const before = this.revision
    try {
      let raw: string
      try { raw = readFileSync(this.path, 'utf8') } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
        this.value = { ...this.defaults }
        this.persisted = false
        this.revision = 'profile'
        if (notify && before !== this.revision) this.emit()
        return
      }
      const revision = createHash('sha256').update(raw).digest('hex')
      if (revision === this.revision) return
      const parsed = JSON.parse(raw) as Record<string, unknown>
      if (!parsed || (parsed.version !== SETTINGS_VERSION && !LEGACY_SETTINGS_VERSIONS.has(parsed.version as number))) throw new Error('settings format')
      const candidate = parsed.version === 1
        ? {
            autoDistill: parsed.autoDistill,
            autoDistillEvery: parsed.autoDistillEvery,
            autoDistillCooldownMin: parsed.autoDistillCooldownMin,
            autoDistillMinTools: parsed.autoDistillMinTools,
          }
        : Object.fromEntries(ALLOWED_FIELDS
            .filter((key) => Object.prototype.hasOwnProperty.call(parsed, key))
            .map((key) => [key, parsed[key]]))
      if (validateMemoirSettingsPatch(candidate, this.defaults) !== undefined) throw new Error('settings values')
      this.value = resolveMemoirSettings(candidate, this.defaults)
      this.persisted = true
      this.revision = revision
    } catch {
      // Boot/read retain the last good value; mutations must never destroy an
      // unreadable, future-version or malformed document.
      if (strict) throw new Error({
        zh: '设置文件不可读或格式不受支持；已保留原件，请检查文件后重试。',
        en: 'Settings are unreadable or unsupported; the original file was preserved. Check it before retrying.',
        de: 'Die Einstellungen sind nicht lesbar oder werden nicht unterstützt. Die Originaldatei wurde beibehalten. Bitte prüfen und erneut versuchen.',
        ru: 'Настройки недоступны или имеют неподдерживаемый формат. Исходный файл сохранён. Проверьте его и повторите попытку.',
      }[this.value.language])
    }
    if (notify && before !== this.revision) this.emit()
  }

  private save(value: MemoirSettings): void {
    const file: MemoirSettingsFile = { version: SETTINGS_VERSION, ...value }
    writeFileAtomic(this.path, JSON.stringify(file, null, 2) + '\n')
  }
}

export class SettingsConflictError extends Error {
  constructor(language: MemoirLanguage) {
    super({
      zh: '设置已在其他窗口修改，请刷新后重试。',
      en: 'Settings changed in another window. Refresh and retry.',
      de: 'Die Einstellungen wurden in einem anderen Fenster geändert. Bitte aktualisieren und erneut versuchen.',
      ru: 'Настройки изменены в другом окне. Обновите страницу и повторите попытку.',
    }[language])
  }
}

/** v0.5.3 compatibility export. */
export { MemoirSettingsStore as AutoDistillSettingsStore }
