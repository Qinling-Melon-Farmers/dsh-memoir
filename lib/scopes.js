import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { projectKey, withFileLock, writeFileAtomic } from './store.js';
import { SettingsConflictError, validateMemoirSettingsPatch } from './settings.js';
const keys = ['autoDistill', 'autoDistillEvery', 'autoDistillCooldownMin', 'autoDistillMinTools'];
const hash = (value) => createHash('sha256').update(value).digest('hex');
const keyOf = (cwd) => hash(projectKey(cwd));
const invalid = () => { throw new Error('Invalid Memoir workspace settings'); };
function validateOverrides(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return invalid();
    const fields = Object.keys(value);
    if (fields.some(k => !keys.includes(k)) ||
        (fields.length && validateMemoirSettingsPatch(value)))
        invalid();
}
/** Separate from global settings so resetting global defaults never clears opt-outs.
 * Each operation reads one snapshot, including writes by other host processes. */
export class ScopeStore {
    path;
    constructor(settingsPath) { this.path = settingsPath + '.scopes.json'; }
    load() {
        let raw;
        try {
            raw = readFileSync(this.path, 'utf8');
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return { version: 1, revision: 'empty', projects: [] };
            throw error;
        }
        const doc = JSON.parse(raw);
        if (doc?.version !== 1 || !doc.revision || typeof doc.revision !== 'string' || !Array.isArray(doc.projects))
            return invalid();
        const found = new Set();
        for (const rule of doc.projects) {
            if (!rule || typeof rule.key !== 'string' || !/^[a-f0-9]{64}$/.test(rule.key) || found.has(rule.key)
                || typeof rule.disabled !== 'boolean' || !Array.isArray(rule.sessions)
                || rule.sessions.some(id => typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)))
                invalid();
            validateOverrides(rule.overrides);
            found.add(rule.key);
        }
        return doc;
    }
    /** Invalid policy must never silently enable memory or stop a DSH turn. */
    policy(agent) {
        try {
            const { projects } = this.load();
            const session = agent?.session;
            const cwd = session?.header?.cwd;
            const id = session?.id ?? agent?.id;
            const parent = session?.header?.parentSession;
            const project = cwd && keyOf(cwd);
            const sessionKey = id && hash(id);
            const parentKey = parent && hash(parent);
            const rule = projects.find(r => r.key === project);
            const denied = rule?.disabled || projects.some(r => (sessionKey && r.sessions.includes(sessionKey)) || (parentKey && r.sessions.includes(parentKey)));
            return { enabled: !denied, overrides: rule?.overrides ?? {} };
        }
        catch {
            return { enabled: false, overrides: {} };
        }
    }
    projectFilter() {
        try {
            const excluded = new Set(this.load().projects.filter(r => r.disabled).map(r => r.key));
            return (cwd) => !excluded.has(keyOf(cwd));
        }
        catch {
            return () => false;
        }
    }
    get(cwd, id) {
        const doc = this.load();
        const rule = doc.projects.find(r => r.key === keyOf(cwd));
        return { revision: doc.revision, disabled: rule?.disabled ?? false,
            sessionDisabled: id ? !!rule?.sessions.includes(hash(id)) : null, overrides: rule?.overrides ?? {} };
    }
    update(cwd, id, payload, revision) {
        if (!payload || typeof payload !== 'object' || Array.isArray(payload))
            return invalid();
        const patch = payload;
        if (!Object.keys(patch).length || Object.keys(patch).some(k => !['disabled', 'sessionDisabled', 'overrides'].includes(k)))
            invalid();
        if ('disabled' in patch && typeof patch.disabled !== 'boolean')
            invalid();
        if ('sessionDisabled' in patch && (!id || typeof patch.sessionDisabled !== 'boolean'))
            invalid();
        if ('overrides' in patch)
            validateOverrides(patch.overrides);
        mkdirSync(dirname(this.path), { recursive: true });
        return withFileLock(this.path + '.lock', () => {
            const doc = this.load();
            if (doc.revision !== revision)
                throw new SettingsConflictError('en');
            const key = keyOf(cwd);
            const rule = doc.projects.find(r => r.key === key) ?? { key, disabled: false, overrides: {}, sessions: [] };
            if (typeof patch.disabled === 'boolean')
                rule.disabled = patch.disabled;
            if (id && typeof patch.sessionDisabled === 'boolean') {
                const sessions = new Set(rule.sessions);
                if (patch.sessionDisabled)
                    sessions.add(hash(id));
                else
                    sessions.delete(hash(id));
                rule.sessions = [...sessions];
            }
            if ('overrides' in patch)
                rule.overrides = patch.overrides;
            doc.projects = doc.projects.filter(r => r.key !== key);
            if (rule.disabled || rule.sessions.length || Object.keys(rule.overrides).length)
                doc.projects.push(rule);
            doc.revision = randomUUID();
            writeFileAtomic(this.path, JSON.stringify(doc) + '\n', 0o600);
            return this.get(cwd, id);
        });
    }
}
