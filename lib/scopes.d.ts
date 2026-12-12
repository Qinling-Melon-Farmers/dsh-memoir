import type { MemoirSettings } from './settings.js';
interface Agent {
    id?: string;
    session?: {
        id?: string;
        header?: {
            cwd?: string;
            parentSession?: string;
        };
    };
}
/** Separate from global settings so resetting global defaults never clears opt-outs.
 * Each operation reads one snapshot, including writes by other host processes. */
export declare class ScopeStore {
    readonly path: string;
    constructor(settingsPath: string);
    private load;
    /** Invalid policy must never silently enable memory or stop a DSH turn. */
    policy(agent?: Agent): {
        enabled: boolean;
        overrides: Partial<Pick<MemoirSettings, "autoDistill" | "autoDistillEvery" | "autoDistillMinTools" | "autoDistillCooldownMin">>;
    };
    projectFilter(): (cwd: string) => boolean;
    get(cwd: string, id?: string): {
        revision: string;
        disabled: boolean;
        sessionDisabled: boolean | null;
        overrides: Partial<Pick<MemoirSettings, "autoDistill" | "autoDistillEvery" | "autoDistillMinTools" | "autoDistillCooldownMin">>;
    };
    update(cwd: string, id: string | undefined, payload: unknown, revision: string): {
        revision: string;
        disabled: boolean;
        sessionDisabled: boolean | null;
        overrides: Partial<Pick<MemoirSettings, "autoDistill" | "autoDistillEvery" | "autoDistillMinTools" | "autoDistillCooldownMin">>;
    };
}
export {};
