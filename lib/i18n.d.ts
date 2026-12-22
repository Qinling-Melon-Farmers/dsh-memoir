/** Locale-aware copy used by every agent-facing dsh-memoir surface. */
import { type MemoirLanguage } from './languages.js';
export { MEMOIR_LANGUAGES, DEFAULT_MEMOIR_LANGUAGE, resolveMemoirLanguage } from './languages.js';
export type { MemoirLanguage } from './languages.js';
export type MemoirLanguageSource = MemoirLanguage | (() => MemoirLanguage);
export interface SectionCopy {
    label: string;
    header: string;
}
type SectionKey = 'work' | 'lessons' | 'actions' | 'note';
export interface HostCopy {
    guidance: string;
    sectionHeading: string;
    distillPrompt: string;
    distillOrigin: (turn: number) => string;
    sections: Record<SectionKey, SectionCopy>;
    hotMemory: {
        header: string;
        actions: string;
        lessons: string;
        recent: string;
    };
    markdown: {
        title: string;
        intro: string[];
        empty: string;
    };
    record: {
        description: string;
        section: string;
        title: string;
        content: string;
        importance: string;
        pinned: string;
        supersedes: string;
        tags: string;
        resolution: string;
        targetId: string;
        needsResolution: (count: number) => string;
        resolutionInstruction: string;
        updated: string;
        superseded: string;
        recorded: string;
        noWorkspace: string;
    };
    update: {
        description: string;
        id: string;
        section: string;
        title: string;
        content: string;
        importance: string;
        pinned: string;
        status: string;
        supersedes: string;
        tags: string;
        rendered: string;
        noWorkspace: string;
        notFound: (id: string) => string;
    };
    read: {
        description: (defaultLimit: number) => string;
        scope: string;
        section: string;
        query: string;
        limit: (defaultLimit: number, maxLimit: number) => string;
        detail: string;
        clipped: (total: number, shown: number) => string;
        noWorkspace: string;
        projectEmpty: (cwd: string, filtered: boolean) => string;
        globalEmpty: string;
        outputClipped: (limit: number) => string;
        path: string;
        updated: string;
    };
    governance: {
        targetRequired: string;
        targetCandidate: string;
        targetMissing: (id: string) => string;
        resolutionRequired: string;
        updateMissing: (id: string) => string;
        forceTargetUnused: string;
    };
    routes: {
        malformed: string;
        notFound: string;
        method: string;
        contentType: string;
        absolutePath: string;
        forbiddenPath: string;
        section: (keys: string) => string;
        resolution: string;
        invalidResolution: string;
    };
    validation: {
        payloadObject: string;
        section: (keys: string) => string;
        contentRequired: string;
        title: string;
        titleOrNull: string;
        importance: string;
        pinned: string;
        status: (keys: string) => string;
        supersedes: string;
        tags: string;
        patchObject: string;
        updateRequired: string;
        contentNotEmpty: string;
        settingsObject: string;
        settingRequired: string;
        unknownSetting: (key: string) => string;
        booleanSetting: (key: string) => string;
        integerSetting: (key: string) => string;
        language: string;
        cooldown: string;
        hotMax: string;
        readMax: string;
    };
}
export declare function reliabilityCopy(language: MemoirLanguage): {
    contentLimit: (limit: number) => string;
    listLimit: (field: string, count: number, length: number) => string;
    candidateChanged: string;
};
export declare function languageFrom(source: MemoirLanguageSource | undefined): MemoirLanguage;
export declare function hostCopy(language: MemoirLanguage): HostCopy;
export declare function sectionCopy(section: SectionKey, language: MemoirLanguage): SectionCopy;
export declare const maintenanceCopy: {
    readonly zh: {
        readonly id: "仅限当前项目的活跃记忆 ID，精确读取，不与其他筛选组合。";
        readonly revision: "原样传回候选的 revision；确认 update 或 supersede 时必填。版本变化后重新读取。";
        readonly related: "相关记录（仅供参考，已保存）";
    };
    readonly en: {
        readonly id: "Exact active ID in this project only. Use without search filters.";
        readonly revision: "Copy the candidate revision verbatim. Required to confirm update or supersede. Read again on conflict.";
        readonly related: "Related entries (advisory, already saved)";
    };
    readonly de: {
        readonly id: "Aktive ID im aktuellen Projekt, ohne andere Filter.";
        readonly revision: "Übernimm die revision des Kandidaten unverändert. Für update oder supersede erforderlich. Bei Konflikten erneut lesen.";
        readonly related: "Ähnliche Einträge (Hinweis, bereits gespeichert)";
    };
    readonly ru: {
        readonly id: "Точный ID активной записи текущего проекта. Без других фильтров.";
        readonly revision: "Передай revision кандидата без изменений. Обязательно для подтверждения update или supersede. При конфликте прочитай заново.";
        readonly related: "Связанные записи (для справки, уже сохранено)";
    };
};
