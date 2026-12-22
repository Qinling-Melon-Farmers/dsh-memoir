window.__ModuleLoader__.load({
	id: "dsh-memoir",
	factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// <define:__MEMOIR_PACKAGE_INFO__>
var define_MEMOIR_PACKAGE_INFO_default = { version: "0.11.0", hostRange: ">=0.2.0-rc.1 <0.3.0-0 || >=0.2.1-alpha.1 <0.2.1 || >=0.2.2-rc.1 <0.2.2 || 0.2.3-alpha.3 || >=0.3.0-rc.1 <0.3.1-0", sdkBaseline: "0.2.2-rc.3" };

// src/client/index.tsx
var import_react8 = require("react");

// src/client/api.ts
var MemoirApiError = class extends Error {
  status;
  constructor(message, status) {
    super(message);
    this.status = status;
    this.name = "MemoirApiError";
  }
};
async function readEnvelope(response) {
  let body;
  try {
    body = await response.json();
  } catch {
    throw new MemoirApiError(`HTTP ${response.status}: invalid JSON response`, response.status);
  }
  if (typeof body !== "object" || body === null || body.ok !== true) {
    const record = body;
    const message = record && typeof record.error === "object" && record.error !== null && typeof record.error.message === "string" ? record.error.message : `HTTP ${response.status}`;
    throw new MemoirApiError(message, response.status);
  }
  return body.value;
}
function query(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== void 0 && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text === "" ? "" : "?" + text;
}
var MemoirApi = class {
  async health(path) {
    return readEnvelope(await this.fetchImpl("/api/dsh-memoir/health" + query({ path })));
  }
  async scope(path, sessionId, change) {
    const response = await this.fetchImpl("/api/dsh-memoir/scopes" + query({ path, sessionId }), change && {
      method: "PUT",
      headers: { "content-type": "application/json", "if-match": change.revision },
      body: JSON.stringify({
        disabled: change.disabled,
        overrides: change.overrides,
        sessionDisabled: change.sessionDisabled ?? void 0
      })
    });
    return readEnvelope(response);
  }
  fetchImpl;
  /**
   * @param fetchImpl - injectable fetch (defaults to globalThis.fetch).
   */
  constructor(fetchImpl) {
    this.fetchImpl = fetchImpl ?? ((...args) => globalThis.fetch(...args));
  }
  /** Read one project's memory (empty project shape when unknown). */
  async project(path, options = {}) {
    const response = await this.fetchImpl("/api/dsh-memoir/project" + query({ path, ...options }));
    return readEnvelope(response);
  }
  /** Read the cross-project global index. */
  async global(options = {}) {
    const response = await this.fetchImpl("/api/dsh-memoir/global" + query({ ...options }));
    return readEnvelope(response);
  }
  /** Read runtime diagnostics (cache hit rates, snapshot/hot-memory stats). */
  async diagnostics(path) {
    const response = await this.fetchImpl("/api/dsh-memoir/diagnostics" + query({ path }));
    return readEnvelope(response);
  }
  /** Read all live settings and whether they come from Web overrides. */
  async settings() {
    const response = await this.fetchImpl("/api/dsh-memoir/settings");
    return readEnvelope(response);
  }
  /** Persist and immediately apply the complete runtime policy. */
  async updateSettings(settings, revision) {
    const response = await this.fetchImpl("/api/dsh-memoir/settings", {
      method: "PUT",
      headers: { "content-type": "application/json", ...revision === void 0 ? {} : { "if-match": revision } },
      body: JSON.stringify(settings)
    });
    return readEnvelope(response);
  }
  /** Remove the Web override and restore the profile defaults captured at boot. */
  async resetSettings(revision) {
    const response = await this.fetchImpl("/api/dsh-memoir/settings", {
      method: "DELETE",
      headers: { "content-type": "application/json", ...revision === void 0 ? {} : { "if-match": revision } },
      body: "{}"
    });
    return readEnvelope(response);
  }
  /**
   * Ranked search over the host RetrievalEngine (v0.4.2) — the same ranking
   * memoir_read uses, so the GUI search and the agent recall never diverge.
   */
  async search(options) {
    const response = await this.fetchImpl("/api/dsh-memoir/search" + query({
      scope: options.scope,
      path: options.path,
      section: options.section,
      query: options.query,
      limit: options.limit === void 0 ? void 0 : String(options.limit),
      status: options.status
    }));
    return readEnvelope(response);
  }
  /** Hot-memory preview for one workspace (the inspector). */
  async hotMemory(path) {
    const response = await this.fetchImpl("/api/dsh-memoir/hot-memory" + query({ path }));
    return readEnvelope(response);
  }
  /** Record one entry (host regenerates PROJECT_MEMORY.md). */
  async record(payload) {
    const response = await this.fetchImpl("/api/dsh-memoir/entries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    return readEnvelope(response);
  }
  /** Delete one entry by id. */
  async remove(payload) {
    const response = await this.fetchImpl("/api/dsh-memoir/entries", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    return readEnvelope(response);
  }
  /** Update entry content or lifecycle metadata without deleting. */
  async update(payload) {
    const response = await this.fetchImpl("/api/dsh-memoir/entries", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    return readEnvelope(response);
  }
};

// src/client/i18n.ts
var dictionaries = {
  zh: {
    "health.recordConflict": "\u5019\u9009\u5DF2\u53D8\u5316\uFF0C\u5217\u8868\u5DF2\u5237\u65B0\u3002\u8349\u7A3F\u5DF2\u4FDD\u7559\uFF0C\u8BF7\u91CD\u65B0\u63D0\u4EA4\u4EE5\u6838\u5BF9\u3002",
    "health.title": "\u8BB0\u5FC6\u4F53\u68C0",
    "health.description": "\u53EA\u8BFB\u68C0\u67E5\u53EF\u80FD\u91CD\u590D\u3001\u51B2\u7A81\u6216\u8FC7\u65F6\u7684\u8BB0\u5FC6\u3002\u8BF7\u9010\u6761\u6838\u5BF9\u540E\u518D\u64CD\u4F5C\u3002",
    "health.run": "\u5F00\u59CB\u4F53\u68C0",
    "health.empty": "\u672A\u53D1\u73B0\u5019\u9009\u9879\u3002",
    "health.failed": "\u4F53\u68C0\u6682\u4E0D\u53EF\u7528",
    "health.conflict": "\u8BB0\u5F55\u5DF2\u53D8\u5316\uFF0C\u5DF2\u5237\u65B0\u7ED3\u679C\uFF0C\u8BF7\u6838\u5BF9\u540E\u91CD\u8BD5\u3002",
    "health.confirm": "\u786E\u8BA4\u5BF9\u9009\u4E2D\u7684\u8BB0\u5FC6\u6267\u884C\u6B64\u64CD\u4F5C\uFF1F",
    "health.duplicate": "\u53EF\u80FD\u91CD\u590D",
    "health.stale": "\u53EF\u80FD\u8FC7\u65F6",
    "health.advice": "\u8BF7\u6838\u5BF9\u6765\u6E90\u548C\u6B63\u6587\uFF0C\u518D\u9009\u62E9\u7F16\u8F91\u3001\u5F52\u6863\u6216\u4FDD\u7559\u4E00\u6761\u5E76\u66FF\u4EE3\u53E6\u4E00\u6761\u3002",
    "health.keepReplace": "\u4FDD\u7559\u6B64\u6761\u5E76\u66FF\u4EE3\u53E6\u4E00\u6761",
    "health.ignore": "\u6682\u65F6\u5FFD\u7565",
    "health.noSource": "\u65E0\u6765\u6E90",
    "maintenance.title": "\u8BB0\u5FC6\u7EF4\u62A4\u7EDF\u8BA1",
    "maintenance.recorded": "\u65B0\u589E",
    "maintenance.updated": "\u66F4\u65B0",
    "maintenance.superseded": "\u66FF\u4EE3",
    "maintenance.forceRecorded": "\u5F3A\u5236\u65B0\u589E",
    "maintenance.candidates": "\u5019\u9009",
    "maintenance.unresolved": "\u5F85\u88C1\u51B3\u8FD4\u56DE\u6B21\u6570",
    "maintenance.staleRejected": "\u62D2\u7EDD\u8FC7\u671F\u64CD\u4F5C",
    "maintenance.sameSession": "\u540C\u4F1A\u8BDD",
    "maintenance.crossSession": "\u8DE8\u4F1A\u8BDD",
    "maintenance.reminders": "\u63D0\u9192",
    "maintenance.distilled": "\u5DF2\u84B8\u998F",
    "health.kind.conflict": "\u53EF\u80FD\u51B2\u7A81",
    "update.unavailable": "\u8BF7\u5728\u5BBF\u4E3B\u63D2\u4EF6\u9875\u68C0\u67E5\u66F4\u65B0",
    "update.idle": "\u5C1A\u672A\u68C0\u67E5\u66F4\u65B0",
    "update.checking": "\u6B63\u5728\u68C0\u67E5\u66F4\u65B0\u2026",
    "update.unknown": "\u6682\u65F6\u65E0\u6CD5\u786E\u8BA4\u66F4\u65B0",
    "update.current": "\u5F53\u524D\u6CA1\u6709\u65B0\u7684\u7A33\u5B9A\u7248",
    "update.available": "\u6709\u517C\u5BB9\u7684\u7A33\u5B9A\u7248\u53EF\u66F4\u65B0",
    "update.incompatible": "\u65B0\u7248\u9700\u8981\u517C\u5BB9\u7684 DSH\uFF0C\u8BF7\u5728\u63D2\u4EF6\u9875\u67E5\u770B",
    "update.check": "\u68C0\u67E5\u66F4\u65B0",
    "guide.label": "\u8BB0\u5FC6\u63D2\u4EF6\u4FE1\u606F\u4E0E\u5FEB\u6377\u5165\u53E3",
    "guide.repository": "GitHub \u9879\u76EE",
    "guide.settings": "\u6253\u5F00\u8BB0\u5FC6\u8BBE\u7F6E",
    "sidebar.description": "\u8FB9\u5BF9\u8BDD\u8FB9\u67E5\u770B\u9879\u76EE\u8BB0\u5FC6\u3001Hot Memory \u4E0E\u6765\u6E90\u3002",
    "about.title": "\u5173\u4E8E\u4E0E\u5E2E\u52A9",
    "notice.title": "\u672C\u7248\u66F4\u65B0",
    "notice.dismiss": "\u77E5\u9053\u4E86",
    "notice.reopen": "\u67E5\u770B\u672C\u7248\u66F4\u65B0",
    "scope.global": "\u5168\u5C40\u9ED8\u8BA4\u8BBE\u7F6E",
    "scope.hint": "\u5728\u4F1A\u8BDD\u7684\u300C\u8BB0\u5FC6 \u2192 \u8BB0\u5FC6\u8BBE\u7F6E\u300D\u4E2D\u5355\u72EC\u8BBE\u7F6E\u9879\u76EE\u548C\u4F1A\u8BDD\u3002",
    "scope.project": "\u5F53\u524D\u9879\u76EE",
    "scope.disable": "\u505C\u7528\u9879\u76EE\u8BB0\u5FC6",
    "scope.session": "\u4EC5\u505C\u7528\u6B64\u4F1A\u8BDD\u7684\u8BB0\u5FC6",
    "scope.inherit": "\u7EE7\u627F\u5168\u5C40",
    "scope.own": "\u9879\u76EE\u81EA\u5B9A\u4E49",
    "scope.save": "\u4FDD\u5B58\u9879\u76EE\u4E0E\u4F1A\u8BDD\u8BBE\u7F6E",
    "scope.saved": "\u5DF2\u4FDD\u5B58",
    "scope.boundary": "\u505C\u7528\u540E\u4FDD\u7559\u5386\u53F2\uFF0C\u505C\u6B62\u540E\u7EED\u6CE8\u5165\u3001\u5DE5\u5177\u8BFB\u5199\u548C\u84B8\u998F\u63D0\u9192\u3002\u5DF2\u53D1\u9001\u7684\u5185\u5BB9\u65E0\u6CD5\u64A4\u56DE\u3002",
    "scope.missing": "\u65E0\u6CD5\u786E\u8BA4\u5F53\u524D\u5DE5\u4F5C\u533A\u6216\u4F1A\u8BDD\u3002\u8BF7\u5728\u9879\u76EE\u4F1A\u8BDD\u4E2D\u53D1\u9001\u6D88\u606F\u540E\u91CD\u8BD5\u3002",
    "scope.blocked": "\u9879\u76EE\u505C\u7528\u671F\u95F4\uFF0C\u6240\u6709\u4F1A\u8BDD\u5747\u505C\u7528\u3002",
    "notice.features": "\u8BB0\u5FC6\u5E26\u4E0A\u4E86\u7A33\u5B9A ID\u3002\u7EE7\u7EED\u540C\u4E00\u9879\u5DE5\u4F5C\u65F6\uFF0C\u52A9\u624B\u53EF\u7CBE\u786E\u8BFB\u53D6\u5E76\u66F4\u65B0\u8FDB\u5EA6\u3002\u7ED3\u8BBA\u6539\u53D8\u65F6\uFF0C\u53EF\u7528\u65B0\u8BB0\u5F55\u66FF\u4EE3\u65E7\u7ED3\u8BBA\u5E76\u4FDD\u7559\u5386\u53F2\u3002",
    "notice.details": "\u5982\u4F55\u6574\u7406\u65E7\u8BB0\u5FC6",
    "notice.configure": "\u6253\u5F00\u300C\u8BB0\u5FC6\u4F53\u68C0\u300D\u5E76\u5F00\u59CB\u68C0\u67E5\uFF0C\u6838\u5BF9\u53EF\u80FD\u91CD\u590D\u3001\u51B2\u7A81\u6216\u8FC7\u65F6\u7684\u8BB0\u5F55\u3002\u68C0\u67E5\u672C\u8EAB\u4E0D\u4F1A\u6539\u5199\u8BB0\u5FC6\u3002",
    "notice.example": "\u4F8B\u5982\uFF0C\u90E8\u7F72\u65B9\u5F0F\u4ECE\u624B\u52A8\u6539\u4E3A\u81EA\u52A8\u65F6\uFF0C\u5148\u6838\u5BF9\u4E24\u6761\u8BB0\u5F55\u7684\u9002\u7528\u9879\u76EE\u3001\u6765\u6E90\u4E0E\u65F6\u95F4\uFF0C\u518D\u4FDD\u7559\u73B0\u884C\u89C4\u5219\u5E76\u66FF\u4EE3\u65E7\u89C4\u5219\u3002",
    "notice.stop": "\u5982\u679C\u5176\u4ED6\u4F1A\u8BDD\u521A\u521A\u4FEE\u6539\u4E86\u5019\u9009\uFF0C\u8BF7\u5237\u65B0\u5E76\u91CD\u65B0\u786E\u8BA4\u3002\u4F53\u68C0\u5EFA\u8BAE\u53EF\u80FD\u8BEF\u5224\uFF0C\u53EF\u4EE5\u6682\u65F6\u5FFD\u7565\u3002",
    "notice.compat": "\u652F\u6301 DSH 0.3.0-rc.4\u3002\u5DF2\u6709\u8BB0\u5FC6\u4E0E\u9879\u76EE\u8BBE\u7F6E\u7EE7\u7EED\u53EF\u7528\u3002\u65E7\u65E5\u5FD7\u4FEE\u590D\u5DE5\u5177\u4ECD\u4E0D\u9002\u7528\u4E8E 0.3.0\u3002",
    "notice.privacy": "\u516C\u544A\u968F\u5305\u5185\u7F6E\uFF0C\u4E0D\u8054\u7F51\u3001\u4E0D\u6539\u8BB0\u5FC6\u3002\u786E\u8BA4\u540E\u672C\u7248\u672C\u4E0D\u518D\u81EA\u52A8\u663E\u793A\uFF1B\u53EF\u5728\u201C\u5173\u4E8E\u4E0E\u5E2E\u52A9\u201D\u91CD\u770B\u3002",
    "about.host": "\u652F\u6301\u7684 DSH \u8303\u56F4",
    "about.baseline": "\u5F00\u53D1 SDK \u57FA\u7EBF",
    "about.maintainer": "\u7EF4\u62A4\u8005",
    "about.repositoryNote": "\u4EE5\u4E0B\u662F\u8BB0\u5FC6\u63D2\u4EF6\u7684\u9879\u76EE\u4ED3\u5E93\uFF0C\u4E0D\u662F\u5F53\u524D\u4F1A\u8BDD\u5DE5\u4F5C\u533A\u7684 Git \u4ED3\u5E93\u3002",
    "about.links": "\u63D2\u4EF6\u9879\u76EE\u4E0E\u5E2E\u52A9\u94FE\u63A5",
    "about.readmeFile": "README.md",
    "about.docs": "\u4F7F\u7528\u6587\u6863",
    "about.releases": "\u7248\u672C\u4E0E\u66F4\u65B0\u65E5\u5FD7",
    "about.issues": "\u95EE\u9898\u53CD\u9988",
    "about.updates": "\u66F4\u65B0\u63D0\u793A\u901A\u8FC7\u5BBF\u4E3B\u67E5\u8BE2 npm \u7248\u672C\u53CA\u517C\u5BB9\u6027\uFF0C\u4E0D\u4E0A\u4F20\u8BB0\u5FC6\u6216\u5DE5\u4F5C\u533A\u8DEF\u5F84\uFF1B\u53EA\u63D0\u793A\u7A33\u5B9A\u7248\uFF0C15 \u5206\u949F\u5185\u590D\u7528\u68C0\u67E5\u7ED3\u679C\u3002\u5B9E\u9645\u5B89\u88C5\u9700\u5728\u539F\u751F\u63D2\u4EF6\u7BA1\u7406\u5668\u786E\u8BA4\uFF0C\u4E0D\u81EA\u52A8\u5347\u7EA7\u3002",
    "snapshot.disk": "\u4F1A\u8BDD\u5FEB\u7167\u6301\u4E45\u5316",
    "snapshot.restored": "\u4ECE\u78C1\u76D8\u6062\u590D",
    "snapshot.created": "\u5EFA\u7ACB\u65B0\u57FA\u7EBF",
    "snapshot.failures": "\u6301\u4E45\u5316\u5931\u8D25",
    "snapshot.last": "\u6700\u8FD1\u78C1\u76D8\u64CD\u4F5C",
    "snapshot.idle": "\u5C1A\u672A\u8BFB\u53D6",
    "snapshot.volatile": "\u964D\u7EA7\u4E3A\u8FDB\u7A0B\u5185\u5FEB\u7167",
    "snapshot.degraded": "\u65E0\u6CD5\u4FDD\u8BC1\u91CD\u542F\u540E\u524D\u7F00\u4E00\u81F4\uFF1B\u8BF7\u68C0\u67E5\u5FEB\u7167\u5B58\u50A8",
    "snapshot.invalid-record": "\u683C\u5F0F\u6216\u6821\u9A8C\u4E0D\u7B26\uFF0C\u539F\u6587\u4EF6\u5DF2\u4FDD\u7559",
    "snapshot.record-too-large": "\u8D85\u51FA\u5FEB\u7167\u5927\u5C0F\u4E0A\u9650",
    "snapshot.unavailable": "\u8BFB\u5199\u4E0D\u53EF\u7528\u6216\u9501\u8D85\u65F6",
    "snapshot.retention": "LRU \u4EC5\u9650\u5236\u5185\u5B58\uFF1B\u78C1\u76D8\u5FEB\u7167\u65E0\u81EA\u52A8\u8FC7\u671F\u3002\u65E7\u4F1A\u8BDD\u9996\u6B21\u5347\u7EA7\u53EF\u80FD\u5EFA\u7ACB\u4E00\u6B21\u65B0\u57FA\u7EBF\uFF1B\u4E0D\u4FDD\u8BC1\u670D\u52A1\u7AEF\u7F13\u5B58\u547D\u4E2D\u3002",
    "distill.title": "\u81EA\u52A8\u84B8\u998F\u751F\u547D\u5468\u671F",
    "distill.worked": "\u7D2F\u8BA1\u6709\u6548\u5DE5\u4F5C\u56DE\u5408",
    "distill.agents": "\u8DDF\u8E2A Agent",
    "distill.note": "\u672C\u6B21\u8FDB\u7A0B\u5185\u7EDF\u8BA1\uFF1B\u63D0\u9192\u6210\u529F\u4E0D\u4EE3\u8868\u8BB0\u5FC6\u5DF2\u5199\u5165\u3002\u505C\u7528\u81EA\u52A8\u84B8\u998F\u540E\u4ECD\u53EF\u624B\u52A8\u8BB0\u5F55\u3002",
    "distill.last": "\u6700\u8FD1\u51B3\u7B56",
    "distill.disabled": "\u81EA\u52A8\u84B8\u998F\u5DF2\u5173\u95ED",
    "distill.subagent": "\u5B50\u4EE3\u7406\u8DF3\u8FC7",
    "distill.aborted": "\u4E2D\u6B62\u8DF3\u8FC7",
    "distill.idle": "\u65E0\u5DE5\u5177\u6D3B\u52A8",
    "distill.recorded": "\u672C\u56DE\u5408\u5DF2\u4FDD\u5B58\u8BB0\u5FC6\u6216\u66F4\u65B0",
    "distill.unavailable": "\u4F1A\u8BDD\u6D3B\u52A8\u6295\u5F71\u4E0D\u53EF\u7528\uFF0C\u5DF2\u5B89\u5168\u8DF3\u8FC7",
    "writes.title": "\u5B9E\u9645\u5199\u5165\u7ED3\u679C",
    "writes.persisted": "\u5DF2\u4FDD\u5B58\u5199\u5165 / \u66F4\u65B0",
    "writes.afterReminder": "\u5176\u4E2D\uFF1A\u63D0\u9192\u6240\u5728\u56DE\u5408\u540E\u7EED\u4FDD\u5B58",
    "writes.failed": "\u5DE5\u5177\u7ED3\u679C\u5931\u8D25",
    "writes.canceled": "\u5DE5\u5177\u7ED3\u679C\u53D6\u6D88",
    "writes.needsResolution": "\u76F8\u4F3C\u8BB0\u5FC6\u5F85\u786E\u8BA4\uFF08\u672A\u5199\u5165\uFF09",
    "writes.receiptFailed": "\u5DF2\u4FDD\u5B58\u4F46\u56DE\u5408\u56DE\u6267\u4E0D\u53EF\u7528",
    "writes.note": "\u4EC5\u7EDF\u8BA1\u672C\u8FDB\u7A0B\u5185 Agent \u5DE5\u5177\uFF1B\u4FDD\u5B58\u540E\u4ECD\u53EF\u80FD\u88AB\u5BBF\u4E3B\u5224\u5B9A\u53D6\u6D88\uFF0C\u56E0\u6B64\u8BA1\u6570\u53EF\u91CD\u53E0\u3002\u4FDD\u5B58\u4E0E\u63D0\u9192\u7684\u5173\u8054\u4E0D\u8BC1\u660E\u56E0\u679C\u6216\u8BB0\u5FC6\u5185\u5BB9\u6B63\u786E\u3002",
    "distill.duplicate": "\u91CD\u590D\u6216\u8FC7\u671F\u56DE\u5408",
    "distill.interval": "\u672A\u8FBE\u56DE\u5408\u95F4\u9694",
    "distill.tools": "\u672A\u8FBE\u5DE5\u5177\u8C03\u7528\u9608\u503C",
    "distill.cooldown": "\u51B7\u5374\u4E2D",
    "distill.queued": "\u5DF2\u6392\u5165\u72EC\u7ACB\u6536\u5C3E\u56DE\u5408",
    "distill.distillation": "\u8BB0\u5FC6\u6536\u5C3E\u56DE\u5408\uFF0C\u4E0D\u518D\u89E6\u53D1\u84B8\u998F",
    "distill.failed": "\u63D0\u9192\u63D0\u4EA4\u5931\u8D25",
    "entry.label": "\u8BB0\u5FC6",
    "entry.tooltip": "\u6253\u5F00\u8BB0\u5FC6\u9762\u677F\uFF08\u9879\u76EE\u8BB0\u5FC6 / \u5168\u5C40\u8BB0\u5FC6\uFF09",
    "panel.title": "\u8BB0\u5FC6 Memoir",
    "panel.close": "\u5173\u95ED",
    "panel.refresh": "\u5237\u65B0",
    "surface.navigation": "\u8BB0\u5FC6\u529F\u80FD\u533A",
    "surface.browse": "\u8BB0\u5FC6\u6D4F\u89C8",
    "surface.settings": "\u8BB0\u5FC6\u8BBE\u7F6E",
    "surface.hotMemory": "Hot Memory",
    "surface.diagnostics": "\u8BCA\u65AD",
    "browse.scope": "\u8BB0\u5FC6\u8303\u56F4",
    "tab.project": "\u9879\u76EE\u8BB0\u5FC6",
    "tab.global": "\u5168\u5C40\u8BB0\u5FC6",
    "entry.expand": "\u5C55\u5F00\u6B63\u6587",
    "entry.collapse": "\u6536\u8D77\u6B63\u6587",
    "toolbar.search": "\u641C\u7D22\u6807\u9898\u4E0E\u6B63\u6587\u2026",
    "toolbar.add": "\u6DFB\u52A0\u8BB0\u5FC6",
    "toolbar.cancel": "\u53D6\u6D88",
    "form.section": "\u5206\u7C7B",
    "form.title": "\u6807\u9898\uFF08\u53EF\u9009\uFF09",
    "form.content": "\u5185\u5BB9",
    "form.importance": "\u91CD\u8981\u5EA6",
    "form.importanceHint": "1 \u6700\u4F4E\uFF0C5 \u6700\u9AD8\uFF1B\u4F1A\u5F71\u54CD Hot Memory \u6392\u5E8F\u3002",
    "form.tags": "\u6807\u7B7E",
    "form.supersedes": "\u66FF\u4EE3\u7684\u8BB0\u5FC6 ID",
    "form.pinned": "\u7F6E\u9876\u8FD9\u6761\u8BB0\u5FC6",
    "form.pinnedHint": "\u7F6E\u9876\u6761\u76EE\u5728 Hot Memory \u9009\u62E9\u4E2D\u4F18\u5148\u3002",
    "form.submit": "\u8BB0\u5F55",
    "form.placeholder.title": "\u4E00\u53E5\u8BDD\u6807\u9898\uFF0C\u5982\u300C\u4FEE\u590D pet \u60AC\u505C\u95EA\u9000\u300D",
    "form.placeholder.content": "\u5177\u4F53\u505A\u4E86\u4EC0\u4E48\u3001\u7ED3\u8BBA\u3001\u6559\u8BAD\u6216\u4E0B\u4E00\u6B65\u600E\u4E48\u505A\u3002\u5EFA\u8BAE\u7CBE\u70BC\u3001\u53EF\u6267\u884C\u3002",
    "form.placeholder.tags": "\u9017\u53F7\u5206\u9694\uFF0C\u4F8B\u5982 release, windows",
    "form.placeholder.supersedes": "\u9017\u53F7\u5206\u9694\u7684\u65E7\u8BB0\u5FC6 ID\uFF08\u53EF\u9009\uFF09",
    "empty.project": "\u672C\u9879\u76EE\u6682\u65E0\u6301\u4E45\u8BB0\u5FC6",
    "empty.projectHint": "\u8BA9 agent \u7528 memoir_record \u6C89\u6DC0\u7ECF\u9A8C\uFF0C\u6216\u70B9\u300C\u6DFB\u52A0\u8BB0\u5FC6\u300D\u624B\u52A8\u8BB0\u5F55\u3002",
    "empty.workspace": "\u672A\u6253\u5F00\u9879\u76EE\u4F1A\u8BDD",
    "empty.workspaceHint": "\u6253\u5F00\u4E00\u4E2A\u9879\u76EE\u4F1A\u8BDD\u540E\uFF0C\u8FD9\u91CC\u663E\u793A\u8BE5\u9879\u76EE\u7684\u6301\u4E45\u8BB0\u5FC6\u3002",
    "empty.global": "\u5168\u5C40\u7D22\u5F15\u4E3A\u7A7A",
    "empty.globalHint": "\u5728\u4EFB\u4F55\u9879\u76EE\u91CC\u7528 memoir_record \u8BB0\u5F55\u540E\uFF0C\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u4F9B\u8DE8\u9879\u76EE\u68C0\u7D22\u3002",
    "empty.search": "\u6CA1\u6709\u5339\u914D\u7684\u6761\u76EE",
    "load.failed": "\u52A0\u8F7D\u5931\u8D25",
    "record.failed": "\u8BB0\u5F55\u5931\u8D25",
    "update.failed": "\u66F4\u65B0\u5931\u8D25",
    "delete.failed": "\u5220\u9664\u5931\u8D25",
    "delete.confirm": "\u5220\u9664\u8FD9\u6761\u8BB0\u5FC6\uFF1F",
    "updated": "\u66F4\u65B0\u4E8E",
    "entries": "\u6761",
    "pagination.showing": "\u5DF2\u663E\u793A",
    "pagination.projects": "\u5DF2\u663E\u793A\u9879\u76EE",
    "pagination.more": "\u52A0\u8F7D\u66F4\u591A",
    "project.expandAll": "\u5168\u90E8\u5C55\u5F00",
    "project.collapseAll": "\u5168\u90E8\u6298\u53E0",
    "project.unscoped": "\u672A\u5F52\u5C5E",
    "project.unscopedHint": "\u6CA1\u6709\u9879\u76EE\u6765\u6E90\u7684\u5386\u53F2\u8BB0\u5FC6",
    "session": "\u4F1A\u8BDD",
    "source.label": "\u6765\u6E90",
    "source.turn": "\u56DE\u5408",
    "source.open": "\u6253\u5F00\u6765\u6E90\u4F1A\u8BDD\uFF08\u56DE\u5408\u7F16\u53F7\u53EF\u590D\u5236\uFF09",
    "source.copy": "\u590D\u5236\u4F1A\u8BDD\u4E0E\u56DE\u5408\u6807\u8BC6",
    "source.copied": "\u5DF2\u590D\u5236",
    "sections.work": "\u5DE5\u4F5C\u8BB0\u5F55",
    "sections.lessons": "\u7ECF\u9A8C\u6559\u8BAD",
    "sections.actions": "\u884C\u52A8\u6307\u5357",
    "sections.note": "\u5907\u6CE8",
    "diag.title": "Memory Diagnostics",
    "diag.revision": "Store revision",
    "diag.snapshot": "Session snapshots",
    "diag.cache": "Store cache",
    "diag.render": "Render cache",
    "diag.hot": "Hot memory",
    "diag.retrieval": "Retrieval \u7D22\u5F15",
    "diag.qcache": "Query cache",
    "diag.lastQuery": "\u6700\u8FD1\u67E5\u8BE2",
    "diag.snapshotInfo": "\u4F1A\u8BDD\u5FEB\u7167",
    "diag.unavailable": "\u8BCA\u65AD\u4FE1\u606F\u6682\u4E0D\u53EF\u7528",
    "diag.hits": "\u547D\u4E2D",
    "diag.misses": "\u672A\u547D\u4E2D",
    "diag.items": "\u6761",
    "diag.budget": "\u9884\u7B97",
    "diag.documents": "\u6587\u6863",
    "diag.terms": "\u8BCD\u9879",
    "diag.epoch": "\u4EE3\u6B21",
    "diag.evicted": "\u5DF2\u6DD8\u6C70",
    "diag.returned": "\u8FD4\u56DE/\u5019\u9009",
    "inspector.title": "Hot Memory \u9884\u89C8",
    "inspector.empty": "\u672C\u5DE5\u4F5C\u533A\u6682\u65E0 Hot Memory",
    "inspector.selected": "\u5DF2\u9009\u8BB0\u5FC6",
    "search.ranked": "\u6309\u76F8\u5173\u6027\u6392\u5E8F",
    "filter.status": "\u72B6\u6001",
    "filter.section": "\u5206\u7C7B",
    "filter.all": "\u5168\u90E8",
    "status.active": "\u6D3B\u8DC3",
    "status.superseded": "\u5DF2\u88AB\u66FF\u4EE3",
    "status.archived": "\u5DF2\u5F52\u6863",
    "lifecycle.pin": "\u7F6E\u9876",
    "lifecycle.unpin": "\u53D6\u6D88\u7F6E\u9876",
    "lifecycle.edit": "\u7F16\u8F91",
    "lifecycle.save": "\u4FDD\u5B58\u66F4\u65B0",
    "lifecycle.supersede": "\u6807\u8BB0\u5DF2\u66FF\u4EE3",
    "lifecycle.unsupersede": "\u6062\u590D\u6D3B\u8DC3",
    "lifecycle.archive": "\u5F52\u6863",
    "lifecycle.restore": "\u6062\u590D",
    "similarity.title": "\u53D1\u73B0\u76F8\u4F3C\u8BB0\u5FC6\uFF0C\u672C\u6B21\u5C1A\u672A\u5199\u5165",
    "similarity.description": "\u8BF7\u9009\u62E9\u66F4\u65B0\u5DF2\u6709\u8BB0\u5FC6\u3001\u7528\u65B0\u7ED3\u8BBA\u66FF\u4EE3\u5B83\uFF0C\u6216\u660E\u786E\u4FDD\u7559\u4E24\u6761\uFF1B\u63D2\u4EF6\u4E0D\u4F1A\u81EA\u52A8\u5220\u9664\u6216\u5408\u5E76\u3002",
    "similarity.kind.duplicate": "\u7591\u4F3C\u91CD\u590D",
    "similarity.kind.conflict": "\u53EF\u80FD\u51B2\u7A81",
    "similarity.titleScore": "\u6807\u9898",
    "similarity.update": "\u66F4\u65B0\u8FD9\u4E00\u6761",
    "similarity.supersede": "\u7528\u65B0\u7ED3\u8BBA\u66FF\u4EE3",
    "similarity.force": "\u4ECD\u7136\u4FDD\u7559\u4E24\u6761",
    "similarity.back": "\u8FD4\u56DE\u4FEE\u6539",
    "similarity.reason.not-reviewed-for-90-days": "\u81F3\u5C11 90 \u5929\u672A\u66F4\u65B0\u6B63\u6587\u6216\u6807\u9898",
    "similarity.reason.exact-content": "\u6B63\u6587\u4E00\u81F4",
    "similarity.reason.exact-title": "\u6807\u9898\u4E00\u81F4",
    "similarity.reason.high-title-overlap": "\u6807\u9898\u9AD8\u5EA6\u76F8\u4F3C",
    "similarity.reason.high-token-overlap": "Token \u9AD8\u91CD\u5408",
    "similarity.reason.bm25-candidate": "BM25 \u9AD8\u76F8\u5173",
    "similarity.reason.same-topic-different-content": "\u540C\u4E3B\u9898\u4F46\u5185\u5BB9\u4E0D\u540C",
    "settings.title": "\u8BB0\u5FC6\u8BBE\u7F6E",
    "settings.description": "\u5B8C\u6574\u8FD0\u884C\u65F6\u8BBE\u7F6E\uFF1B\u4FDD\u5B58\u540E\u7ACB\u5373\u5E94\u7528\uFF0C\u5E76\u6301\u4E45\u5316\u5230\u672C\u673A DSH \u7528\u6237\u76EE\u5F55\u3002",
    "settings.language": "Agent \u4F7F\u7528\u8BED\u8A00",
    "settings.languageHint": "\u63A7\u5236\u5DE5\u5177\u8BF4\u660E\u3001\u81EA\u52A8\u84B8\u998F\u3001Hot Memory \u6807\u9898\u3001\u5DE5\u5177\u7ED3\u679C\u548C\u9519\u8BEF\uFF1B\u4E0D\u6539\u53D8 Web \u754C\u9762\u8BED\u8A00\u3002",
    "settings.language.zh": "\u4E2D\u6587",
    "settings.language.en": "English",
    "settings.language.de": "Deutsch\uFF08\u5FB7\u8BED\uFF09",
    "settings.language.ru": "\u0420\u0443\u0441\u0441\u043A\u0438\u0439\uFF08\u4FC4\u8BED\uFF09",
    "settings.expand": "\u5C55\u5F00",
    "settings.collapse": "\u6298\u53E0",
    "settings.announce": "\u5411 Agent \u6CE8\u5165\u8BB0\u5FC6",
    "settings.announceHint": "\u5173\u95ED\u540E\u4E0D\u518D\u5411\u7CFB\u7EDF\u63D0\u793A\u6CE8\u5165\u63D2\u4EF6\u8BF4\u660E\u4E0E Hot Memory\uFF0C\u4F46\u5DE5\u5177\u548C GUI \u4FDD\u6301\u53EF\u7528\u3002",
    "settings.group.distill": "\u81EA\u52A8\u84B8\u998F",
    "settings.group.memory": "Hot Memory\u3001\u53EC\u56DE\u4E0E\u7F13\u5B58",
    "settings.enabled": "\u542F\u7528\u81EA\u52A8\u84B8\u998F",
    "settings.enabledHint": "\u5728\u9876\u5C42 agent \u7684\u6709\u6548\u5DE5\u4F5C\u56DE\u5408\u7ED3\u675F\u65F6\u63D0\u9192\u5F52\u7EB3\u8BB0\u5FC6\u3002",
    "settings.autoDistillEvery": "\u5DE5\u4F5C\u56DE\u5408\u95F4\u9694",
    "settings.autoDistillEveryHint": "\u6BCF\u7D2F\u8BA1 N \u4E2A worked turn \u6700\u591A\u63D0\u9192\u4E00\u6B21\uFF08\u6700\u5C0F 1\uFF09\u3002",
    "settings.autoDistillCooldownMin": "\u51B7\u5374\u65F6\u95F4\uFF08\u5206\u949F\uFF09",
    "settings.autoDistillCooldownMinHint": "\u4E24\u6B21\u6210\u529F\u63D0\u9192\u81F3\u5C11\u95F4\u9694 M \u5206\u949F\uFF08\u6700\u5C0F 0\uFF09\u3002",
    "settings.autoDistillMinTools": "\u6700\u4F4E\u5DE5\u5177\u8C03\u7528\u6570",
    "settings.autoDistillMinToolsHint": "\u89E6\u53D1\u56DE\u5408\u81F3\u5C11\u5305\u542B K \u6B21\u5DE5\u5177\u8C03\u7528\uFF08\u6700\u5C0F 1\uFF09\u3002",
    "settings.hotMemoryTokens": "Hot Memory \u76EE\u6807 tokens",
    "settings.hotMemoryTokensHint": "\u5E38\u89C4\u9009\u62E9\u9884\u7B97\uFF0C\u5FC5\u987B\u4E0D\u5927\u4E8E\u786C\u4E0A\u9650\u3002",
    "settings.hotMemoryMaxTokens": "Hot Memory \u786C\u4E0A\u9650",
    "settings.hotMemoryMaxTokensHint": "\u4EFB\u4F55\u65B0\u4F1A\u8BDD\u5FEB\u7167\u90FD\u4E0D\u4F1A\u8D85\u8FC7\u6B64\u9884\u7B97\u3002",
    "settings.readDefaultLimit": "\u9ED8\u8BA4\u53EC\u56DE\u6761\u6570",
    "settings.readDefaultLimitHint": "memoir_read \u672A\u4F20 limit \u65F6\u4F7F\u7528\u3002",
    "settings.readMaxLimit": "\u6700\u5927\u53EC\u56DE\u6761\u6570",
    "settings.readMaxLimitHint": "memoir_read \u7684\u5B9E\u65F6\u4E0A\u9650\uFF0C\u4E0D\u5C0F\u4E8E\u9ED8\u8BA4\u503C\u3002",
    "settings.sessionSnapshotMax": "\u4F1A\u8BDD\u5FEB\u7167\u5BB9\u91CF",
    "settings.sessionSnapshotMaxHint": "\u51BB\u7ED3\u63D0\u793A\u524D\u7F00\u7684 LRU \u5BB9\u91CF\uFF1B\u7F29\u5C0F\u65F6\u7ACB\u5373\u6DD8\u6C70\u6700\u65E7\u9879\u3002",
    "settings.queryCacheSize": "\u67E5\u8BE2\u7F13\u5B58\u5BB9\u91CF",
    "settings.queryCacheSizeHint": "BM25 \u67E5\u8BE2 LRU \u5BB9\u91CF\uFF1B\u7F29\u5C0F\u65F6\u7ACB\u5373\u6DD8\u6C70\u6700\u65E7\u9879\u3002",
    "settings.andHint": "\u4E09\u4E2A\u9891\u7387\u6761\u4EF6\u6309 AND \u5224\u5B9A\uFF1Bidle\u3001aborted\u3001subagent \u548C\u5DF2\u8BB0\u5F55\u8BB0\u5FC6\u7684\u56DE\u5408\u4E0D\u4F1A\u89E6\u53D1\u3002",
    "settings.liveHint": "\u9884\u7B97\u548C\u53EC\u56DE\u9650\u5236\u7ACB\u5373\u5F71\u54CD\u65B0\u8BF7\u6C42\uFF1B\u5DF2\u51BB\u7ED3\u7684\u4F1A\u8BDD\u5FEB\u7167\u4E0D\u4F1A\u91CD\u5199\uFF0C\u4EE5\u4FDD\u6301\u63D0\u793A\u524D\u7F00\u7F13\u5B58\u7A33\u5B9A\u3002",
    "settings.source": "\u5F53\u524D\u6765\u6E90",
    "settings.source.profile": "\u542F\u52A8\u914D\u7F6E",
    "settings.source.web": "Web \u6301\u4E45\u5316\u8986\u76D6",
    "settings.save": "\u4FDD\u5B58\u5E76\u7ACB\u5373\u5E94\u7528",
    "settings.reset": "\u6062\u590D\u542F\u52A8\u914D\u7F6E",
    "settings.saved": "\u5DF2\u4FDD\u5B58\uFF0C\u540E\u7EED\u56DE\u5408\u7ACB\u5373\u751F\u6548\u3002",
    "settings.resetDone": "\u5DF2\u6062\u590D\u672C\u6B21\u542F\u52A8\u65F6\u7684\u914D\u7F6E\u3002",
    "settings.reload": "\u91CD\u65B0\u52A0\u8F7D\u8BBE\u7F6E\uFF08\u653E\u5F03\u672C\u9875\u4FEE\u6539\uFF09",
    "settings.invalid": "\u8BF7\u8F93\u5165\u6709\u6548\u6570\u503C\uFF1A\u6574\u6570\u9879\u4E0D\u5C0F\u4E8E 1\u3001\u51B7\u5374\u4E0D\u5C0F\u4E8E 0\uFF1B\u786C\u4E0A\u9650\u4E0D\u5F97\u5C0F\u4E8E\u76EE\u6807\u6216\u9ED8\u8BA4\u503C\u3002",
    "settings.loadFailed": "\u8BBE\u7F6E\u52A0\u8F7D\u5931\u8D25",
    "settings.saveFailed": "\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25"
  },
  en: {
    "health.recordConflict": "The candidate changed and the list was refreshed. Your draft is preserved; submit it again to check.",
    "health.title": "Memory health",
    "health.description": "Run a read-only check for possible duplicates, conflicts and stale records. Review each item before acting.",
    "health.run": "Run health check",
    "health.empty": "No candidates found.",
    "health.failed": "Health check unavailable",
    "health.conflict": "Records changed. Results were refreshed; review before retrying.",
    "health.confirm": "Confirm this action on the selected record?",
    "health.duplicate": "Possible duplicate",
    "health.stale": "Possibly stale",
    "health.advice": "Review the sources and contents; edit, archive, or keep one and supersede the other.",
    "health.keepReplace": "Keep this and supersede the other",
    "health.ignore": "Ignore for now",
    "health.noSource": "No source",
    "maintenance.title": "Memory maintenance",
    "maintenance.recorded": "Recorded",
    "maintenance.updated": "Updated",
    "maintenance.superseded": "Superseded",
    "maintenance.forceRecorded": "Force recorded",
    "maintenance.candidates": "Candidates",
    "maintenance.unresolved": "Decisions requested",
    "maintenance.staleRejected": "Stale rejected",
    "maintenance.sameSession": "Same session",
    "maintenance.crossSession": "Cross session",
    "maintenance.reminders": "Reminders",
    "maintenance.distilled": "Distilled",
    "health.kind.conflict": "Possible conflict",
    "update.unavailable": "Check updates in the host Plugins page",
    "update.idle": "Updates not checked",
    "update.checking": "Checking updates\u2026",
    "update.unknown": "Unable to confirm updates",
    "update.current": "No newer stable release",
    "update.available": "Compatible stable update available",
    "update.incompatible": "New release requires a compatible DSH; see Plugins",
    "update.check": "Check updates",
    "guide.label": "Memoir identity and shortcuts",
    "guide.repository": "GitHub project",
    "guide.settings": "Open memory settings",
    "sidebar.description": "Browse project memory, Hot Memory and sources alongside your chat.",
    "about.title": "About & help",
    "notice.title": "What\u2019s new",
    "notice.dismiss": "Got it",
    "notice.reopen": "View release highlights",
    "scope.global": "Global defaults",
    "scope.hint": "Open Memory \u2192 Memory settings in a conversation to customize a project or session.",
    "scope.project": "Current project",
    "scope.disable": "Disable project memory",
    "scope.session": "Disable memory for this session only",
    "scope.inherit": "Inherit global",
    "scope.own": "Project override",
    "scope.save": "Save project and session settings",
    "scope.saved": "Saved",
    "scope.boundary": "Disabling keeps history and stops future injection, tool access and reminders. Content already sent cannot be withdrawn.",
    "scope.missing": "Workspace or session unavailable. Send a message in a project conversation and retry.",
    "scope.blocked": "Memory is disabled for every session in this project.",
    "notice.features": "Stable IDs let the assistant read a specific memory, update progress or supersede an outdated decision while keeping its history.",
    "notice.details": "Review existing memories",
    "notice.configure": "Open Memory health and run a scan to check for possible duplicates, conflicts and stale records. The scan is read-only.",
    "notice.example": "If deployment changed from manual to automated, compare the scope, sources and dates before choosing which policy to keep.",
    "notice.stop": "If another session changes a candidate, refresh and confirm again. You can ignore suggestions that do not apply.",
    "notice.compat": "Supports DSH 0.3.0-rc.4. Existing memories and project settings remain available. Legacy log repair is still unavailable on 0.3.0.",
    "notice.privacy": "Bundled offline; no memory changes. Acknowledge once per version, or reopen from About & help.",
    "about.host": "Supported DSH range",
    "about.baseline": "Development SDK baseline",
    "about.maintainer": "Maintainer",
    "about.repositoryNote": "These links belong to the memory plugin, not the current workspace Git repository.",
    "about.links": "Plugin project and help links",
    "about.readmeFile": "README.en.md",
    "about.docs": "Documentation",
    "about.releases": "Releases & changelog",
    "about.issues": "Report an issue",
    "about.updates": "Update notices ask the host for npm versions and compatibility, without sending memories or workspace paths. Only stable releases are shown; checks are cached for 15 minutes. Confirm installation in the native Plugins page; nothing updates automatically.",
    "snapshot.disk": "Durable session snapshots",
    "snapshot.restored": "Restored from disk",
    "snapshot.created": "New baselines",
    "snapshot.failures": "Persistence failures",
    "snapshot.last": "Last disk operation",
    "snapshot.idle": "Not read yet",
    "snapshot.volatile": "Process-local fallback",
    "snapshot.degraded": "Prefix stability across restart is not guaranteed; check snapshot storage",
    "snapshot.invalid-record": "Invalid format or hash; original file preserved",
    "snapshot.record-too-large": "Snapshot size limit exceeded",
    "snapshot.unavailable": "Storage unavailable or lock timeout",
    "snapshot.retention": "LRU bounds RAM only; disk snapshots do not auto-expire. Older sessions may establish a new baseline once after upgrade. Server-side cache hits are not guaranteed.",
    "distill.title": "Automatic distillation lifecycle",
    "distill.worked": "Eligible worked turns",
    "distill.agents": "Tracked agents",
    "distill.note": "Process-local counters; a submitted reminder does not confirm a memory write. Manual recording remains available when disabled.",
    "distill.last": "Latest decision",
    "distill.disabled": "Automatic distillation disabled",
    "distill.subagent": "Subagent skipped",
    "distill.aborted": "Aborted turn skipped",
    "distill.idle": "No tool activity",
    "distill.recorded": "Memory write or update persisted in this turn",
    "distill.unavailable": "Activity projection unavailable; skipped safely",
    "writes.title": "Actual write outcomes",
    "writes.persisted": "Persisted writes / updates",
    "writes.afterReminder": "Of these: later saves in a reminded turn",
    "writes.failed": "Failed tool results",
    "writes.canceled": "Canceled tool results",
    "writes.needsResolution": "Similarity needs resolution (no write)",
    "writes.receiptFailed": "Saved but turn receipt unavailable",
    "writes.note": "Process-local Agent tools only. Host cancellation may follow a save, so counts may overlap. Correlation with a reminder proves neither causation nor semantic correctness.",
    "distill.duplicate": "Duplicate or stale turn",
    "distill.interval": "Turn interval not reached",
    "distill.tools": "Tool threshold not reached",
    "distill.cooldown": "Cooldown active",
    "distill.queued": "Separate wrap-up turn queued",
    "distill.distillation": "Memory wrap-up turn; no recursive reminder",
    "distill.failed": "Reminder submission failed",
    "entry.label": "Memory",
    "entry.tooltip": "Open the memory panel (project / global)",
    "panel.title": "Memory Memoir",
    "panel.close": "Close",
    "panel.refresh": "Refresh",
    "surface.navigation": "Memory sections",
    "surface.browse": "Browse",
    "surface.settings": "Settings",
    "surface.hotMemory": "Hot Memory",
    "surface.diagnostics": "Diagnostics",
    "browse.scope": "Memory scope",
    "tab.project": "Project",
    "tab.global": "Global",
    "entry.expand": "Expand content",
    "entry.collapse": "Collapse content",
    "toolbar.search": "Search titles and content\u2026",
    "toolbar.add": "Add entry",
    "toolbar.cancel": "Cancel",
    "form.section": "Section",
    "form.title": "Title (optional)",
    "form.content": "Content",
    "form.importance": "Importance",
    "form.importanceHint": "1 is lowest and 5 is highest; this affects Hot Memory ranking.",
    "form.tags": "Tags",
    "form.supersedes": "Superseded entry IDs",
    "form.pinned": "Pin this entry",
    "form.pinnedHint": "Pinned entries receive priority during Hot Memory selection.",
    "form.submit": "Record",
    "form.placeholder.title": 'A one-line title, e.g. "Fix pet hover crash"',
    "form.placeholder.content": "What was done, the conclusion, the lesson, or the next step. Concise and actionable.",
    "form.placeholder.tags": "Comma-separated, for example release, windows",
    "form.placeholder.supersedes": "Comma-separated old entry IDs (optional)",
    "empty.project": "No persistent memory in this project yet",
    "empty.projectHint": "Ask the agent to distill via memoir_record, or add an entry manually.",
    "empty.workspace": "No project session open",
    "empty.workspaceHint": "Open a project session to see its persistent memory here.",
    "empty.global": "The global index is empty",
    "empty.globalHint": "Entries recorded via memoir_record in any project appear here for cross-project search.",
    "empty.search": "No matching entries",
    "load.failed": "Failed to load",
    "record.failed": "Failed to record",
    "update.failed": "Failed to update",
    "delete.failed": "Failed to delete",
    "delete.confirm": "Delete this entry?",
    "updated": "Updated",
    "entries": "entries",
    "pagination.showing": "Showing",
    "pagination.projects": "Projects shown",
    "pagination.more": "Load more",
    "project.expandAll": "Expand all",
    "project.collapseAll": "Collapse all",
    "project.unscoped": "Unscoped",
    "project.unscopedHint": "Legacy memories without a project source",
    "session": "session",
    "source.label": "Source",
    "source.turn": "turn",
    "source.open": "Open the source session (turn ID can be copied)",
    "source.copy": "Copy session and turn identifiers",
    "source.copied": "Copied",
    "sections.work": "Work Log",
    "sections.lessons": "Lessons Learned",
    "sections.actions": "Action Guide",
    "sections.note": "Notes",
    "diag.title": "Memory Diagnostics",
    "diag.revision": "Store revision",
    "diag.snapshot": "Session snapshots",
    "diag.cache": "Store cache",
    "diag.render": "Render cache",
    "diag.hot": "Hot memory",
    "diag.retrieval": "Retrieval index",
    "diag.qcache": "Query cache",
    "diag.lastQuery": "Last query",
    "diag.snapshotInfo": "Session snapshot",
    "diag.unavailable": "Diagnostics are temporarily unavailable",
    "diag.hits": "hits",
    "diag.misses": "misses",
    "diag.items": "entries",
    "diag.budget": "budget",
    "diag.documents": "docs",
    "diag.terms": "terms",
    "diag.epoch": "epoch",
    "diag.evicted": "evicted",
    "diag.returned": "returned/candidates",
    "inspector.title": "Hot Memory Inspector",
    "inspector.empty": "No hot memory in this workspace yet",
    "inspector.selected": "Selected memories",
    "search.ranked": "Ranked by relevance",
    "filter.status": "Status",
    "filter.section": "Section",
    "filter.all": "All",
    "status.active": "Active",
    "status.superseded": "Superseded",
    "status.archived": "Archived",
    "lifecycle.pin": "Pin",
    "lifecycle.unpin": "Unpin",
    "lifecycle.edit": "Edit",
    "lifecycle.save": "Save update",
    "lifecycle.supersede": "Mark superseded",
    "lifecycle.unsupersede": "Restore active",
    "lifecycle.archive": "Archive",
    "lifecycle.restore": "Restore",
    "similarity.title": "Similar memory found; nothing has been written yet",
    "similarity.description": "Update the existing memory, supersede it with the new conclusion, or explicitly keep both. The plugin never deletes or merges automatically.",
    "similarity.kind.duplicate": "Likely duplicate",
    "similarity.kind.conflict": "Possible conflict",
    "similarity.titleScore": "title",
    "similarity.update": "Update this entry",
    "similarity.supersede": "Supersede with new",
    "similarity.force": "Keep both anyway",
    "similarity.back": "Back to edit",
    "similarity.reason.not-reviewed-for-90-days": "Title and text unchanged for at least 90 days",
    "similarity.reason.exact-content": "Exact content",
    "similarity.reason.exact-title": "Exact title",
    "similarity.reason.high-title-overlap": "High title overlap",
    "similarity.reason.high-token-overlap": "High token overlap",
    "similarity.reason.bm25-candidate": "High BM25 relevance",
    "similarity.reason.same-topic-different-content": "Same topic, different content",
    "settings.title": "Memory settings",
    "settings.description": "Complete runtime settings; saves apply immediately and persist in the local DSH user directory.",
    "settings.language": "Agent-facing language",
    "settings.languageHint": "Controls tool schemas, automatic distillation, Hot Memory headings, tool results, and errors; it does not change the Web UI language.",
    "settings.language.zh": "Chinese",
    "settings.language.en": "English",
    "settings.language.de": "Deutsch (German)",
    "settings.language.ru": "\u0420\u0443\u0441\u0441\u043A\u0438\u0439 (Russian)",
    "settings.expand": "Expand",
    "settings.collapse": "Collapse",
    "settings.announce": "Inject memory for agents",
    "settings.announceHint": "When off, plugin guidance and Hot Memory leave the system prompt while tools and the GUI remain available.",
    "settings.group.distill": "Auto-distill",
    "settings.group.memory": "Hot Memory, recall, and cache",
    "settings.enabled": "Enable auto-distill",
    "settings.enabledHint": "Prompt top-level agents to distill memory after eligible worked turns.",
    "settings.autoDistillEvery": "Worked-turn interval",
    "settings.autoDistillEveryHint": "Remind at most once per N accumulated worked turns (minimum 1).",
    "settings.autoDistillCooldownMin": "Cooldown (minutes)",
    "settings.autoDistillCooldownMinHint": "Require at least M minutes between successful reminders (minimum 0).",
    "settings.autoDistillMinTools": "Minimum tool calls",
    "settings.autoDistillMinToolsHint": "The triggering turn must contain at least K tool calls (minimum 1).",
    "settings.hotMemoryTokens": "Hot Memory target tokens",
    "settings.hotMemoryTokensHint": "Normal selection budget; it cannot exceed the hard limit.",
    "settings.hotMemoryMaxTokens": "Hot Memory hard limit",
    "settings.hotMemoryMaxTokensHint": "No newly frozen session snapshot exceeds this budget.",
    "settings.readDefaultLimit": "Default recall count",
    "settings.readDefaultLimitHint": "Used when memoir_read omits limit.",
    "settings.readMaxLimit": "Maximum recall count",
    "settings.readMaxLimitHint": "Live memoir_read ceiling; it cannot be below the default.",
    "settings.sessionSnapshotMax": "Session snapshot capacity",
    "settings.sessionSnapshotMaxHint": "LRU capacity for frozen prompt prefixes; shrinking evicts the oldest immediately.",
    "settings.queryCacheSize": "Query cache capacity",
    "settings.queryCacheSizeHint": "BM25 query LRU capacity; shrinking evicts the oldest immediately.",
    "settings.andHint": "All three frequency conditions use AND semantics; idle, aborted, subagent, and already-recorded turns do not trigger.",
    "settings.liveHint": "Budgets and recall limits affect new requests immediately; frozen session snapshots remain unchanged for prompt-prefix cache stability.",
    "settings.source": "Current source",
    "settings.source.profile": "startup profile config",
    "settings.source.web": "persistent Web override",
    "settings.save": "Save and apply now",
    "settings.reset": "Restore startup config",
    "settings.saved": "Saved; subsequent turns use the new policy immediately.",
    "settings.resetDone": "Restored the configuration captured at startup.",
    "settings.reload": "Reload settings (discard local edits)",
    "settings.invalid": "Enter valid values: integer fields are at least 1 and cooldown is at least 0; a hard/maximum value cannot be below its target/default.",
    "settings.loadFailed": "Failed to load settings",
    "settings.saveFailed": "Failed to save settings"
  }
};
var SECTION_KEYS = ["work", "lessons", "actions", "note"];
function detectLanguage(documentLike) {
  const lang = documentLike?.documentElement?.lang;
  return typeof lang === "string" && lang.startsWith("zh") ? "zh" : "en";
}
function translate(lang, key) {
  const dict = dictionaries[lang] ?? dictionaries.en;
  return Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : dictionaries.en[key] ?? key;
}
function makeT(documentLike) {
  return (key) => translate(detectLanguage(documentLike), key);
}

// src/client/scope-settings.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
var fields = ["autoDistill", "autoDistillEvery", "autoDistillCooldownMin", "autoDistillMinTools"];
function ScopeSettings({ api, cwd, sessionId, t }) {
  const [scope, setScope] = (0, import_react.useState)();
  const [defaults, setDefaults] = (0, import_react.useState)();
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [error, setError] = (0, import_react.useState)("");
  const [saved, setSaved] = (0, import_react.useState)(false);
  const [retry, reload] = (0, import_react.useState)(0);
  (0, import_react.useEffect)(() => {
    if (!cwd) return;
    let live = true;
    setScope(void 0);
    setError("");
    Promise.all([api.scope(cwd, sessionId), api.settings()]).then(([value, global]) => {
      if (live) {
        setScope(value);
        setDefaults(global.settings);
      }
    }).catch(() => {
      if (live) setError(t("scope.missing"));
    });
    return () => {
      live = false;
    };
  }, [api, cwd, sessionId, retry]);
  if (!cwd) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("scope.hint") });
  const feedback = error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "memoir-error", role: "alert", children: [
    error,
    " ",
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "memoir-iconbtn", type: "button", onClick: () => reload(retry + 1), children: t("settings.reload") })
  ] });
  if (!scope || !defaults) return feedback || null;
  const change = (patch) => {
    setSaved(false);
    setScope({ ...scope, ...patch });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { className: "memoir-settings-body", onSubmit: async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      setScope(await api.scope(cwd, sessionId, scope));
      setSaved(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { style: { overflowWrap: "anywhere" }, children: [
      t("scope.project"),
      " \xB7 ",
      cwd
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "memoir-settings-switch", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", disabled: busy, checked: scope.disabled, onChange: (e) => change({ disabled: e.target.checked }) }),
      t("scope.disable")
    ] }),
    scope.sessionDisabled !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "memoir-settings-switch", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", disabled: busy || scope.disabled, checked: scope.sessionDisabled, onChange: (e) => change({ sessionDisabled: e.target.checked }) }),
      t("scope.session"),
      " \xB7 ",
      sessionId?.slice(0, 12)
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
      scope.disabled && t("scope.blocked"),
      " ",
      t("scope.boundary")
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "memoir-settings-grid", children: fields.map((key) => {
      const own = scope.overrides[key] !== void 0;
      const value = scope.overrides[key] ?? defaults[key];
      const label = t(key === "autoDistill" ? "settings.enabled" : "settings." + key);
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: label }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "memoir-settings-switch", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", "aria-label": label + " \xB7 " + t("scope.own"), disabled: busy || scope.disabled, checked: own, onChange: (event) => {
            const overrides = { ...scope.overrides };
            if (event.target.checked) Object.assign(overrides, { [key]: value });
            else delete overrides[key];
            change({ overrides });
          } }),
          t(own ? "scope.own" : "scope.inherit")
        ] }),
        key === "autoDistill" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            "aria-label": label,
            disabled: busy || scope.disabled || !own,
            type: "checkbox",
            checked: !!value,
            onChange: (e) => change({ overrides: { ...scope.overrides, autoDistill: e.target.checked } })
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            "aria-label": label,
            disabled: busy || scope.disabled || !own,
            type: "number",
            required: true,
            min: key === "autoDistillCooldownMin" ? 0 : 1,
            step: key === "autoDistillCooldownMin" ? "any" : 1,
            value: Number.isNaN(value) ? "" : Number(value),
            onChange: (e) => change({ overrides: { ...scope.overrides, [key]: e.target.valueAsNumber } })
          }
        )
      ] }, key);
    }) }),
    feedback,
    saved && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "status", children: t("scope.saved") }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "memoir-primary", type: "submit", disabled: busy, children: t("scope.save") })
  ] });
}

// src/client/panel.tsx
var import_react5 = require("react");

// src/client/health.tsx
var import_react2 = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
function HealthPanel({ api, cwd, t, openSource, onChanged }) {
  const [result, setResult] = (0, import_react2.useState)(null);
  const [ignored, setIgnored] = (0, import_react2.useState)([]);
  const [busy, setBusy] = (0, import_react2.useState)(false);
  const [error, setError] = (0, import_react2.useState)("");
  const [editing, setEditing] = (0, import_react2.useState)(null);
  const [content, setContent] = (0, import_react2.useState)("");
  const run = async (conflict = false) => {
    setBusy(true);
    setError(conflict ? t("health.conflict") : "");
    setResult(null);
    setEditing(null);
    try {
      setResult(await api.health(cwd));
      setIgnored([]);
    } catch (e) {
      setError(`${t("health.failed")}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };
  const write = async (entry, patch) => {
    if (!entry.revision || patch.targetRevisions && Object.values(patch.targetRevisions).some((value) => !value)) {
      setError(t("health.failed"));
      return;
    }
    if (!window.confirm(t("health.confirm"))) return;
    setBusy(true);
    setError("");
    try {
      await api.update({ path: cwd, id: entry.id, expectedRevision: entry.revision, ...patch });
      onChanged();
      await run();
    } catch (e) {
      if (e instanceof MemoirApiError && e.status === 409) {
        onChanged();
        await run(true);
      } else setError(`${t("update.failed")}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };
  const card = (entry, other) => {
    const source = entry.source ?? (entry.sessionId ? { sessionId: entry.sessionId } : void 0);
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "memoir-entry", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: entry.title || entry.id }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: entry.content }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "memoir-entry-meta", children: [
        entry.id,
        " \xB7 ",
        new Date(entry.time).toLocaleString(),
        " \xB7 ",
        source?.sessionId || t("health.noSource"),
        source?.turnId !== void 0 ? ` / ${source.turnId}` : ""
      ] }),
      source?.sessionId && openSource ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => openSource(source.sessionId, source.turnId), children: t("source.open") }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "memoir-entry-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "memoir-iconbtn", disabled: busy, onClick: () => {
          setEditing(entry.id);
          setContent(entry.content);
        }, children: t("lifecycle.edit") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "memoir-iconbtn", disabled: busy, onClick: () => void write(entry, { status: "archived" }), children: t("lifecycle.archive") }),
        other && other.id !== entry.id ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "memoir-iconbtn", disabled: busy, onClick: () => void write(entry, { supersedes: [.../* @__PURE__ */ new Set([...entry.supersedes ?? [], other.id])], targetRevisions: { [other.id]: other.revision } }), children: t("health.keepReplace") }) : null
      ] }),
      editing === entry.id ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "memoir-form", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { children: [
          t("form.content"),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { value: content, onChange: (e) => setContent(e.target.value) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", disabled: busy || !content.trim(), onClick: () => void write(entry, { content: content.trim() }), children: t("lifecycle.save") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => setEditing(null), children: t("toolbar.cancel") })
      ] }) : null
    ] }, entry.id);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "memoir-surface-scroll", "data-dsh-part": "health", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "memoir-surface-card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { children: t("health.title") }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: t("health.description") }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "memoir-primary", disabled: busy || !cwd, onClick: () => void run(), children: t("health.run") }),
    !cwd ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: t("empty.workspace") }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { role: "alert", children: error }) : null,
    result && result.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: t("health.empty") }) : null,
    result?.items.map((item, index) => {
      if (ignored.includes(index)) return null;
      const entry = result.entries.find((e) => e.id === item.id);
      const other = result.entries.find((e) => e.id === item.otherId);
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "memoir-similarity-candidate", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h4", { children: [
          t(item.kind === "conflict" ? "health.kind.conflict" : `health.${item.kind}`),
          item.kind !== "stale" && " \xB7 " + Math.round(item.score * 100) + "%"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: t("health.advice") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: item.reasons.map((reason) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "memoir-chip", children: t(`similarity.reason.${reason}`) }, reason)) }),
        entry ? card(entry, other) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: item.id }),
        other ? card(other, entry) : item.otherId ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: item.otherId }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "memoir-iconbtn", disabled: busy, onClick: () => setIgnored([...ignored, index]), children: t("health.ignore") })
      ] }, `${item.id}:${item.otherId ?? ""}:${index}`);
    })
  ] }) });
}

// src/client/about.tsx
var import_react4 = require("react");

// src/client/announcement.ts
var ANNOUNCEMENT_VERSION = "0.11.0";
var ANNOUNCEMENT_KEY = "dsh-memoir:announcement:last-acknowledged";
var EVENT = "dsh-memoir:announcement-acknowledged";
var acknowledged = /* @__PURE__ */ new WeakMap();
function hasAcknowledged(target, version = ANNOUNCEMENT_VERSION) {
  if (acknowledged.get(target) === version) return true;
  try {
    return target.localStorage.getItem(ANNOUNCEMENT_KEY) === version;
  } catch {
    return false;
  }
}
function acknowledgeAnnouncement(target, version = ANNOUNCEMENT_VERSION) {
  acknowledged.set(target, version);
  try {
    target.localStorage.setItem(ANNOUNCEMENT_KEY, version);
  } catch {
  }
  const event = target.document.createEvent("Event");
  event.initEvent(EVENT, false, false);
  target.dispatchEvent(event);
}
function subscribeAnnouncement(target, notify) {
  const storage = (event) => {
    if (event.key !== ANNOUNCEMENT_KEY && event.key !== null) return;
    acknowledged.delete(target);
    notify();
  };
  target.addEventListener(EVENT, notify);
  target.addEventListener("storage", storage);
  return () => {
    target.removeEventListener(EVENT, notify);
    target.removeEventListener("storage", storage);
  };
}

// src/client/updates.tsx
var import_react3 = require("react");

// src/client/plugin-update-status.ts
var PluginUpdateStatus = class {
  manager;
  generation = 0;
  pending;
  checkedAt = 0;
  value = { phase: "unavailable" };
  listeners = /* @__PURE__ */ new Set();
  installedVersion;
  constructor(installedVersion) {
    this.installedVersion = installedVersion;
  }
  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getSnapshot = () => this.value;
  emit(value) {
    this.value = value;
    for (const listener of this.listeners) listener();
  }
  setManager(candidate) {
    const manager = candidate && typeof candidate.listVersions === "function" ? candidate : void 0;
    this.generation++;
    this.manager = manager;
    this.pending = void 0;
    this.checkedAt = 0;
    this.emit({ phase: manager ? "idle" : "unavailable" });
  }
  check = (force = false) => {
    if (!this.manager) return Promise.resolve();
    if (this.pending) return this.pending;
    if (!force && this.checkedAt && Date.now() - this.checkedAt < 15 * 6e4) return Promise.resolve();
    const manager = this.manager, generation = this.generation;
    this.emit({ phase: "checking" });
    this.pending = (async () => {
      try {
        const response = await manager.listVersions("dsh-memoir", {});
        if (generation !== this.generation) return;
        const list = response.ok ? response.value : void 0;
        if (list?.status !== "listed" || list.installed !== this.installedVersion) {
          this.emit({ phase: "unknown" });
          return;
        }
        const stable = list.versions.filter((v) => !v.prerelease && !v.deprecated && v.bundle);
        const compatible = stable.find((v) => !v.incompatible);
        this.emit({ phase: compatible ? "available" : stable.length ? "incompatible" : "current", version: (compatible ?? stable[0])?.version });
        this.checkedAt = Date.now();
      } catch {
        if (generation === this.generation) this.emit({ phase: "unknown" });
      } finally {
        if (generation === this.generation) this.pending = void 0;
      }
    })();
    return this.pending;
  };
};

// src/client/updates.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var UpdateContext = (0, import_react3.createContext)(null);
var empty = { phase: "unavailable" };
var noopSubscribe = () => () => {
};
var emptySnapshot = () => empty;
function UpdateNotice({ t }) {
  const status = (0, import_react3.useContext)(UpdateContext);
  const update = (0, import_react3.useSyncExternalStore)(status?.subscribe ?? noopSubscribe, status?.getSnapshot ?? emptySnapshot);
  (0, import_react3.useEffect)(() => {
    if (update.phase === "idle") void status?.check();
  }, [status, update.phase]);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "memoir-plugin-guide-row", "data-dsh-part": "update-status", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { role: "status", children: [
      t(`update.${update.phase}`),
      update.version ? ` \xB7 ${update.version}` : ""
    ] }),
    update.phase !== "unavailable" && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { className: "memoir-guide-settings", disabled: update.phase === "checking", onClick: () => {
      void status?.check(true);
    }, children: t("update.check") })
  ] });
}
function createPluginUpdates(ctx) {
  const status = new PluginUpdateStatus(define_MEMOIR_PACKAGE_INFO_default.version);
  ctx.effect(() => {
    const watcher = ctx.inject(["remote", "remote.pluginManager"], (optional) => {
      optional.effect(() => {
        status.setManager(optional.remote.pluginManager);
        return () => status.setManager();
      });
    });
    return () => watcher.dispose();
  }, "dsh-memoir: optional host update checks");
  return status;
}

// src/client/about.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var repository = "https://github.com/Qinling-Melon-Farmers/dsh-memoir";
function MemoirAbout({ t, onSettings, settingsTarget, announceOnOpen = false }) {
  const [manualNotice, setManualNotice] = (0, import_react4.useState)(false);
  const seen = (0, import_react4.useSyncExternalStore)(
    (notify) => subscribeAnnouncement(window, notify),
    () => hasAcknowledged(window),
    () => true
  );
  const showNotice = manualNotice || announceOnOpen && !seen;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("aside", { className: "memoir-plugin-guide", "data-dsh-part": "plugin-guide", "aria-label": t("guide.label"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "memoir-plugin-guide-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("strong", { className: "memoir-plugin-identity", children: [
        "dsh-memoir ",
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
          "v",
          define_MEMOIR_PACKAGE_INFO_default.version
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("nav", { className: "memoir-about-links", "aria-label": t("about.links"), children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("a", { href: repository, title: t("about.repositoryNote"), target: "_blank", rel: "noopener noreferrer", referrerPolicy: "no-referrer", children: t("guide.repository") }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("a", { href: `${repository}/blob/main/${t("about.readmeFile")}`, target: "_blank", rel: "noopener noreferrer", referrerPolicy: "no-referrer", children: t("about.docs") }),
        onSettings === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "memoir-guide-settings", "aria-controls": settingsTarget, onClick: onSettings, children: t("guide.settings") })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(UpdateNotice, { t }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("details", { className: "memoir-about", "data-dsh-part": "about", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("summary", { children: t("about.title") }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "memoir-about-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { children: t("sidebar.description") }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("dl", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { children: t("about.host") }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dd", { children: define_MEMOIR_PACKAGE_INFO_default.hostRange }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { children: t("about.baseline") }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dd", { children: define_MEMOIR_PACKAGE_INFO_default.sdkBaseline }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { children: t("about.maintainer") }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dd", { children: "Qinling-Melon-Farmers" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { children: t("about.repositoryNote") }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("nav", { className: "memoir-about-links", "aria-label": t("about.links"), children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("a", { href: repository, target: "_blank", rel: "noopener noreferrer", referrerPolicy: "no-referrer", children: "Qinling-Melon-Farmers/dsh-memoir" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("a", { href: `${repository}/releases`, target: "_blank", rel: "noopener noreferrer", referrerPolicy: "no-referrer", children: t("about.releases") }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("a", { href: `${repository}/issues`, target: "_blank", rel: "noopener noreferrer", referrerPolicy: "no-referrer", children: t("about.issues") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "memoir-about-note", children: t("about.updates") }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "memoir-guide-settings", onClick: () => setManualNotice(true), children: t("notice.reopen") })
      ] })
    ] }),
    showNotice ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { className: "memoir-announcement", "data-dsh-part": "announcement", "aria-label": t("notice.title"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "memoir-plugin-guide-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("strong", { children: [
          t("notice.title"),
          " \xB7 ",
          ANNOUNCEMENT_VERSION
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "memoir-guide-settings", onClick: () => {
          acknowledgeAnnouncement(window);
          setManualNotice(false);
        }, children: t("notice.dismiss") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { children: t("notice.features") }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("details", { className: "memoir-release-details", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("summary", { children: t("notice.details") }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("ol", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("li", { children: t("notice.configure") }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("li", { children: t("notice.example") }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("li", { children: t("notice.stop") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { children: t("notice.compat") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: t("notice.privacy") })
    ] }) : null
  ] });
}

// src/host/languages.ts
var MEMOIR_LANGUAGES = ["zh", "en", "de", "ru"];
var DEFAULT_MEMOIR_LANGUAGE = "zh";
function isMemoirLanguage(value) {
  return typeof value === "string" && MEMOIR_LANGUAGES.some((language) => language === value);
}
function resolveMemoirLanguage(value, fallback = DEFAULT_MEMOIR_LANGUAGE) {
  return isMemoirLanguage(value) ? value : fallback;
}

// src/client/view-model.ts
var ENTRY_PAGE_SIZE = 20;
var PROJECT_PAGE_SIZE = 20;
var ENTRY_PREVIEW_CHAR_LIMIT = 360;
var ENTRY_PREVIEW_LINE_LIMIT = 6;
function entryStatus(entry) {
  return entry.status ?? "active";
}
function countEntryStatuses(entries) {
  const stats = { total: entries.length, active: 0, superseded: 0, archived: 0 };
  for (const entry of entries) stats[entryStatus(entry)] += 1;
  return stats;
}
function filterEntries(entries, status, section) {
  return entries.filter((entry) => (status === "all" || entryStatus(entry) === status) && (section === "all" || entry.section === section));
}
function canonicalProjectPath(path) {
  const normalized = path.trim().replace(/\\/g, "/").replace(/\/{2,}/g, "/").replace(/\/$/, "");
  if (normalized === "") return "__unscoped__";
  return /^[A-Za-z]:\//.test(normalized) ? normalized.toLowerCase() : normalized;
}
function projectTitleFromPath(path) {
  if (path.trim() === "") return "";
  const parts = path.replace(/\\/g, "/").split("/").filter(Boolean);
  return parts.at(-1) ?? path;
}
function projectStats(project) {
  return project.stats ?? countEntryStatuses(project.entries);
}
function buildProjectGroups(projects, status, section) {
  return projects.map((project) => ({
    key: project.key || canonicalProjectPath(project.path),
    path: project.path,
    title: project.title || projectTitleFromPath(project.path),
    updatedAt: project.updatedAt,
    entries: filterEntries(project.entries, status, section),
    stats: projectStats(project)
  })).filter((project) => project.entries.length > 0);
}
function groupRankedResults(results, projects) {
  const metadata = new Map(projects.map((project) => [canonicalProjectPath(project.path), project]));
  const groups = /* @__PURE__ */ new Map();
  for (const result of results) {
    const canonicalPath = canonicalProjectPath(result.projectPath);
    const project = metadata.get(canonicalPath);
    const existing = groups.get(canonicalPath);
    if (existing !== void 0) {
      existing.results.push(result);
      continue;
    }
    groups.set(canonicalPath, {
      key: project?.key || canonicalPath,
      path: project?.path ?? result.projectPath,
      title: project?.title || projectTitleFromPath(result.projectPath),
      updatedAt: project?.updatedAt ?? result.entry.time,
      stats: project === void 0 ? countEntryStatuses([result.entry]) : projectStats(project),
      results: [result]
    });
  }
  return [...groups.values()];
}
function shouldCollapseEntry(content) {
  return content.length > ENTRY_PREVIEW_CHAR_LIMIT || content.split(/\r?\n/).length > ENTRY_PREVIEW_LINE_LIMIT;
}
function nextPageSize(current, total, pageSize) {
  return Math.min(total, current + pageSize);
}

// src/client/panel.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var EMPTY_CWD_TRACKER = {
  getSnapshot: () => "",
  subscribe: () => () => {
  }
};
var parseList = (value) => [...new Set(value.split(/[,，\n]/).map((item) => item.trim()).filter((item) => item !== ""))];
async function copyText(value) {
  try {
    if (navigator.clipboard !== void 0) {
      await navigator.clipboard.writeText(value);
      return true;
    }
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}
function EntryMeta({ entry, t, openSource }) {
  const [copied, setCopied] = (0, import_react5.useState)(false);
  const when = new Date(entry.time);
  const pad = (n) => String(n).padStart(2, "0");
  const timeText = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())} ${pad(when.getHours())}:${pad(when.getMinutes())}`;
  const source = entry.source ?? (entry.sessionId === void 0 ? void 0 : { sessionId: entry.sessionId });
  const sourceText = source === void 0 ? "" : [
    source.sessionId === void 0 ? void 0 : `sessionId=${source.sessionId}`,
    source.turnId === void 0 ? void 0 : `turnId=${source.turnId}`
  ].filter(Boolean).join("\n");
  const copySource = () => {
    void copyText(sourceText).then((ok) => {
      if (!ok) return;
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-entry-meta", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: timeText }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "memoir-chip", children: t("sections." + entry.section) }),
    entry.status !== void 0 && entry.status !== "active" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "memoir-chip", children: t("status." + entry.status) }) : null,
    entry.pinned === true ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "memoir-chip", children: t("lifecycle.pin") }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "memoir-chip", title: t("form.importanceHint"), children: [
      t("form.importance"),
      ": ",
      entry.importance ?? 3
    ] }),
    (entry.tags ?? []).map((tag) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "memoir-chip memoir-tag", children: [
      "#",
      tag
    ] }, tag)),
    (entry.supersedes?.length ?? 0) > 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "memoir-chip", title: entry.supersedes?.join("\n"), children: [
      t("form.supersedes"),
      ": ",
      entry.supersedes?.length
    ] }) : null,
    source !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "memoir-source", children: [
      source.sessionId !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", className: "memoir-source-link", title: t("source.open"), onClick: () => openSource?.(source.sessionId, source.turnId), children: [
        t("source.label"),
        ": ",
        source.sessionId.slice(0, 10),
        source.turnId === void 0 ? "" : ` \xB7 ${t("source.turn")} ${source.turnId}`
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
        t("source.turn"),
        " ",
        source.turnId
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-source-copy", title: t("source.copy"), onClick: copySource, children: copied ? t("source.copied") : "\u29C9" })
    ] }) : null
  ] });
}
function EntryCard({ entry, t, onDelete, onUpdate, openSource, score }) {
  const [editing, setEditing] = (0, import_react5.useState)(false);
  const [contentExpanded, setContentExpanded] = (0, import_react5.useState)(false);
  const [section, setSection] = (0, import_react5.useState)(entry.section);
  const [title, setTitle] = (0, import_react5.useState)(entry.title ?? "");
  const [content, setContent] = (0, import_react5.useState)(entry.content);
  const [importance, setImportance] = (0, import_react5.useState)(String(entry.importance ?? 3));
  const [tags, setTags] = (0, import_react5.useState)((entry.tags ?? []).join(", "));
  const [supersedes, setSupersedes] = (0, import_react5.useState)((entry.supersedes ?? []).join(", "));
  const save = () => {
    if (content.trim() === "" || onUpdate === void 0) return;
    onUpdate(entry, {
      section,
      title: title.trim() === "" ? null : title.trim(),
      content: content.trim(),
      importance: Number(importance),
      tags: parseList(tags),
      supersedes: parseList(supersedes)
    });
    setEditing(false);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-entry", "data-dsh-part": "entry", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-delete", title: t("delete.confirm"), onClick: () => onDelete(entry), children: "\xD7" }),
    onUpdate !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-entry-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => setEditing((value) => !value), children: editing ? t("toolbar.cancel") : t("lifecycle.edit") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => onUpdate(entry, { pinned: entry.pinned !== true }), children: entry.pinned === true ? t("lifecycle.unpin") : t("lifecycle.pin") }),
      (entry.status ?? "active") === "active" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => onUpdate(entry, { status: "superseded" }), children: t("lifecycle.supersede") }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => onUpdate(entry, { status: "active" }), children: t("lifecycle.unsupersede") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => onUpdate(entry, { status: entry.status === "archived" ? "active" : "archived" }), children: entry.status === "archived" ? t("lifecycle.restore") : t("lifecycle.archive") })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(EntryMeta, { entry, t, openSource }),
    score !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "memoir-score", title: t("search.ranked"), children: score.toFixed(3) }) : null,
    editing ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-form memoir-entry-editor", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.section") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("select", { value: section, onChange: (e) => setSection(e.target.value), children: SECTION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: key, children: t("sections." + key) }, key)) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.title") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { value: title, onChange: (e) => setTitle(e.target.value) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.content") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("textarea", { value: content, onChange: (e) => setContent(e.target.value) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-form-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.importance") }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("select", { value: importance, onChange: (e) => setImportance(e.target.value), children: [1, 2, 3, 4, 5].map((value) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value, children: value }, value)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.tags") }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { value: tags, placeholder: t("form.placeholder.tags"), onChange: (e) => setTags(e.target.value) })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.supersedes") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { value: supersedes, placeholder: t("form.placeholder.supersedes"), onChange: (e) => setSupersedes(e.target.value) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-form-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => setEditing(false), children: t("toolbar.cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-primary", onClick: save, children: t("lifecycle.save") })
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
      entry.title !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-entry-title", children: entry.title }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-entry-content", "data-expanded": contentExpanded ? "true" : void 0, "data-collapsible": shouldCollapseEntry(entry.content) ? "true" : void 0, children: entry.content }),
      shouldCollapseEntry(entry.content) ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "button",
        {
          type: "button",
          className: "memoir-content-toggle",
          "aria-expanded": contentExpanded,
          onClick: () => setContentExpanded((value) => !value),
          children: contentExpanded ? t("entry.collapse") : t("entry.expand")
        }
      ) : null
    ] })
  ] });
}
function SectionedEntries({ entries, t, onDelete, onUpdate, openSource, resetKey }) {
  const [limit, setLimit] = (0, import_react5.useState)(ENTRY_PAGE_SIZE);
  (0, import_react5.useEffect)(() => setLimit(ENTRY_PAGE_SIZE), [resetKey]);
  const groups = (0, import_react5.useMemo)(
    () => SECTION_KEYS.map((key) => ({ key, entries: entries.filter((e) => e.section === key) })).filter((g) => g.entries.length > 0),
    [entries]
  );
  if (groups.length === 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-title", children: t("empty.search") }) });
  }
  const visibleCount = groups.reduce((count, group) => count + Math.min(group.entries.length, limit), 0);
  const maxGroupSize = Math.max(...groups.map((group) => group.entries.length));
  const hasMore = visibleCount < entries.length;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_react5.Fragment, { children: [
    groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_react5.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-section-title", children: [
        t("sections." + group.key),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "memoir-count", children: [
          "(",
          group.entries.length,
          ")"
        ] })
      ] }),
      group.entries.slice(0, limit).map((entry) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(EntryCard, { entry, t, onDelete, onUpdate, openSource }, entry.id))
    ] }, group.key)),
    hasMore ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-load-more", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
        t("pagination.showing"),
        " ",
        visibleCount,
        "/",
        entries.length
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => setLimit((value) => nextPageSize(value, maxGroupSize, ENTRY_PAGE_SIZE)), children: t("pagination.more") })
    ] }) : null
  ] });
}
function RankedResults({ results, pending, t, onDelete, onUpdate, openSource }) {
  if (pending) return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty", children: "\u2026" });
  if (results.length === 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-empty", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-title", children: t("empty.search") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-hint", children: t("search.ranked") })
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_react5.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-ranked-note", children: t("search.ranked") }),
    results.map((r) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(EntryCard, { entry: r.entry, score: r.score, t, onDelete: (entry) => onDelete(entry, r.projectPath), onUpdate: (entry, patch) => onUpdate?.(entry, r.projectPath, patch), openSource }, r.entry.id))
  ] });
}
function ProjectDisclosure({ project, open, t, onToggle, children }) {
  const when = new Date(project.updatedAt);
  const title = project.title || t("project.unscoped");
  const path = project.path || t("project.unscopedHint");
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("section", { className: "memoir-project-card", "data-expanded": open ? "true" : void 0, children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", className: "memoir-project-toggle", "aria-expanded": open, onClick: onToggle, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "memoir-project-chevron", "aria-hidden": "true", children: "\u203A" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "memoir-project-heading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "memoir-project-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "memoir-project-title", children: title }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "memoir-project-path", title: project.path, children: path })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "memoir-project-meta", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
            t("status.active"),
            ": ",
            project.stats.active
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
            t("status.archived"),
            ": ",
            project.stats.archived
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
            t("status.superseded"),
            ": ",
            project.stats.superseded
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
            t("updated"),
            " ",
            when.toISOString().slice(0, 16).replace("T", " ")
          ] })
        ] })
      ] })
    ] }),
    open ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-project-body", children }) : null
  ] });
}
function AddForm({ t, onSubmit, onCancel, initial }) {
  const [section, setSection] = (0, import_react5.useState)(initial?.section ?? "lessons");
  const [title, setTitle] = (0, import_react5.useState)(initial?.title ?? "");
  const [content, setContent] = (0, import_react5.useState)(initial?.content ?? "");
  const [importance, setImportance] = (0, import_react5.useState)(String(initial?.importance ?? 3));
  const [pinned, setPinned] = (0, import_react5.useState)(initial?.pinned ?? false);
  const [tags, setTags] = (0, import_react5.useState)((initial?.tags ?? []).join(", "));
  const [supersedes, setSupersedes] = (0, import_react5.useState)((initial?.supersedes ?? []).join(", "));
  const submit = () => {
    if (content.trim() === "") return;
    onSubmit({
      section,
      title: title.trim() === "" ? void 0 : title.trim(),
      content: content.trim(),
      importance: Number(importance),
      pinned,
      tags: parseList(tags),
      supersedes: parseList(supersedes)
    });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-form", "data-dsh-part": "entry-form", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-form-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.section") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("select", { value: section, onChange: (e) => setSection(e.target.value), children: SECTION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: key, children: t("sections." + key) }, key)) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.title") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { value: title, placeholder: t("form.placeholder.title"), onChange: (e) => setTitle(e.target.value) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.content") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("textarea", { value: content, placeholder: t("form.placeholder.content"), onChange: (e) => setContent(e.target.value) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-form-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.importance") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("select", { value: importance, onChange: (e) => setImportance(e.target.value), children: [1, 2, 3, 4, 5].map((value) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value, children: value }, value)) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: t("form.importanceHint") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.tags") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { value: tags, placeholder: t("form.placeholder.tags"), onChange: (e) => setTags(e.target.value) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-field", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("label", { children: t("form.supersedes") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { value: supersedes, placeholder: t("form.placeholder.supersedes"), onChange: (e) => setSupersedes(e.target.value) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "memoir-settings-switch", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { type: "checkbox", checked: pinned, onChange: (e) => setPinned(e.target.checked) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: t("form.pinned") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: t("form.pinnedHint") })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-form-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: onCancel, children: t("toolbar.cancel") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-primary", onClick: submit, children: t("form.submit") })
    ] })
  ] });
}
function SimilarityCandidateCard({ candidate, t, busy, onResolve, openSource }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-similarity-candidate", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-similarity-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: `memoir-chip memoir-similarity-${candidate.kind}`, children: t(`similarity.kind.${candidate.kind}`) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: candidate.entry.title ?? candidate.entry.content.slice(0, 100) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "memoir-score-static", children: [
        Math.round(candidate.score * 100),
        "%"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(EntryMeta, { entry: candidate.entry, t, openSource }),
    candidate.entry.title !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-similarity-content", children: candidate.entry.content }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-similarity-components", children: [
      "BM25 ",
      Math.round(candidate.components.bm25 * 100),
      "% \xB7 ",
      t("similarity.titleScore"),
      " ",
      Math.round(candidate.components.title * 100),
      "% \xB7 Jaccard ",
      Math.round(candidate.components.tokenJaccard * 100),
      "%"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-similarity-reasons", children: candidate.reasons.map((reason) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "memoir-chip", children: t(`similarity.reason.${reason}`) }, reason)) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-form-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", disabled: busy, onClick: () => onResolve("update", candidate.entry.id), children: t("similarity.update") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-primary", disabled: busy, onClick: () => onResolve("supersede", candidate.entry.id), children: t("similarity.supersede") })
    ] })
  ] });
}
function SimilarityResolution({ result, t, busy, onResolve, onBack, openSource }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-similarity", "data-dsh-part": "similarity-resolution", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-similarity-title", children: t("similarity.title") }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-description", children: t("similarity.description") }),
    result.candidates.map((candidate) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SimilarityCandidateCard, { candidate, t, busy, onResolve, openSource }, candidate.entry.id)),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-similarity-footer", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", disabled: busy, onClick: onBack, children: t("similarity.back") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", disabled: busy, onClick: () => onResolve("force-record"), children: t("similarity.force") })
    ] })
  ] });
}
var NUMERIC_SETTINGS = [
  "autoDistillEvery",
  "autoDistillCooldownMin",
  "autoDistillMinTools",
  "hotMemoryTokens",
  "hotMemoryMaxTokens",
  "readDefaultLimit",
  "readMaxLimit",
  "sessionSnapshotMax",
  "queryCacheSize"
];
function MemoirSettingsPanel({ api, t, refreshKey, onChanged, defaultOpen = false, alwaysOpen = false, showDescription = true }) {
  const [open, setOpen] = (0, import_react5.useState)(defaultOpen);
  const [settings, setSettings] = (0, import_react5.useState)(null);
  const [source, setSource] = (0, import_react5.useState)("profile");
  const [baseline, setBaseline] = (0, import_react5.useState)(null);
  const [revision, setRevision] = (0, import_react5.useState)();
  const [draft, setDraft] = (0, import_react5.useState)({
    autoDistillEvery: "1",
    autoDistillCooldownMin: "0",
    autoDistillMinTools: "1",
    hotMemoryTokens: "900",
    hotMemoryMaxTokens: "1200",
    readDefaultLimit: "8",
    readMaxLimit: "30",
    sessionSnapshotMax: "128",
    queryCacheSize: "128"
  });
  const [busy, setBusy] = (0, import_react5.useState)(false);
  const [message, setMessage] = (0, import_react5.useState)(null);
  const [error, setError] = (0, import_react5.useState)(null);
  const applySnapshot = (snapshot) => {
    setError(null);
    setSettings(snapshot.settings);
    setBaseline(snapshot.settings);
    setRevision(snapshot.revision);
    setSource(snapshot.source);
    setDraft(Object.fromEntries(NUMERIC_SETTINGS.map((key) => [key, String(snapshot.settings[key])])));
  };
  (0, import_react5.useEffect)(() => {
    let cancelled = false;
    api.settings().then((value) => {
      if (!cancelled) applySnapshot(value);
    }).catch((e) => {
      if (!cancelled) setError(`${t("settings.loadFailed")}: ${e.message}`);
    });
    return () => {
      cancelled = true;
    };
  }, [api, refreshKey]);
  const save = () => {
    if (settings === null) return;
    const parsed = Object.fromEntries(NUMERIC_SETTINGS.map((key) => [key, Number(draft[key])]));
    const integerKeys = NUMERIC_SETTINGS.filter((key) => key !== "autoDistillCooldownMin");
    const invalidInteger = integerKeys.some((key) => !Number.isSafeInteger(parsed[key]) || parsed[key] < 1);
    if (invalidInteger || !Number.isFinite(parsed.autoDistillCooldownMin) || parsed.autoDistillCooldownMin < 0 || parsed.hotMemoryMaxTokens < parsed.hotMemoryTokens || parsed.readMaxLimit < parsed.readDefaultLimit) {
      setMessage(null);
      setError(t("settings.invalid"));
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    const next = {
      language: settings.language,
      announceToAgent: settings.announceToAgent,
      autoDistill: settings.autoDistill,
      ...parsed
    };
    const patch = Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== baseline?.[key]));
    if (Object.keys(patch).length === 0) {
      setBusy(false);
      return;
    }
    api.updateSettings(patch, revision).then((value) => {
      applySnapshot(value);
      setMessage(t("settings.saved"));
      onChanged();
    }).catch((e) => setError(`${t("settings.saveFailed")}: ${e.message}`)).finally(() => setBusy(false));
  };
  const reset = () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    api.resetSettings(revision).then((value) => {
      applySnapshot(value);
      setMessage(t("settings.resetDone"));
      onChanged();
    }).catch((e) => setError(`${t("settings.saveFailed")}: ${e.message}`)).finally(() => setBusy(false));
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-settings", "data-dsh-part": "settings", children: [
    !alwaysOpen ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", className: "memoir-diagnostics-toggle", "aria-expanded": open, onClick: () => setOpen((value) => !value), children: [
      t("settings.title"),
      " ",
      open ? "\u25BE" : "\u25B8"
    ] }) : null,
    alwaysOpen || open ? settings === null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-body", children: error ?? "\u2026" }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-settings-body", children: [
      showDescription ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-description", children: t("settings.description") }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-grid", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: t("settings.language") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "select",
          {
            value: settings.language,
            onChange: (event) => setSettings({ ...settings, language: resolveMemoirLanguage(event.target.value) }),
            children: MEMOIR_LANGUAGES.map((language) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: language, children: t(`settings.language.${language}`) }, language))
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: t("settings.languageHint") })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "memoir-settings-switch", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "input",
          {
            type: "checkbox",
            checked: settings.announceToAgent,
            onChange: (event) => setSettings({ ...settings, announceToAgent: event.target.checked })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: t("settings.announce") }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: t("settings.announceHint") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-group-title", children: t("settings.group.distill") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "memoir-settings-switch", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "input",
          {
            type: "checkbox",
            checked: settings.autoDistill,
            onChange: (event) => setSettings({ ...settings, autoDistill: event.target.checked })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: t("settings.enabled") }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: t("settings.enabledHint") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-grid", children: ["autoDistillEvery", "autoDistillCooldownMin", "autoDistillMinTools"].map((key) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: t(`settings.${key}`) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "input",
          {
            type: "number",
            min: key === "autoDistillCooldownMin" ? "0" : "1",
            step: key === "autoDistillCooldownMin" ? "0.1" : "1",
            value: draft[key],
            onChange: (event) => setDraft({ ...draft, [key]: event.target.value })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: t(`settings.${key}Hint`) })
      ] }, key)) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-note", children: t("settings.andHint") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-group-title", children: t("settings.group.memory") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-grid", children: ["hotMemoryTokens", "hotMemoryMaxTokens", "readDefaultLimit", "readMaxLimit", "sessionSnapshotMax", "queryCacheSize"].map((key) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "memoir-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: t(`settings.${key}`) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "input",
          {
            type: "number",
            min: "1",
            step: "1",
            value: draft[key],
            onChange: (event) => setDraft({ ...draft, [key]: event.target.value })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: t(`settings.${key}Hint`) })
      ] }, key)) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-note", children: t("settings.liveHint") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-settings-source", children: [
        t("settings.source"),
        ": ",
        t(`settings.source.${source}`)
      ] }),
      error !== null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-error memoir-settings-feedback", children: error }) : null,
      message !== null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-settings-success", children: message }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-form-actions", children: [
        error !== null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", disabled: busy, onClick: () => {
          setBusy(true);
          setMessage(null);
          api.settings().then(applySnapshot).catch((e) => setError(`${t("settings.loadFailed")}: ${e.message}`)).finally(() => setBusy(false));
        }, children: t("settings.reload") }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", disabled: busy || source === "profile", onClick: reset, children: t("settings.reset") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-primary", disabled: busy, onClick: save, children: t("settings.save") })
      ] })
    ] }) : null
  ] });
}
var PANEL_SURFACES = [
  { id: "browse", label: "surface.browse" },
  { id: "settings", label: "surface.settings" },
  { id: "hot-memory", label: "surface.hotMemory" },
  { id: "diagnostics", label: "surface.diagnostics" },
  { id: "health", label: "health.title" }
];
function MemoirPanel({ sessionId, controller, api, cwdTracker = EMPTY_CWD_TRACKER, cwd: fixedCwd, t, openSource, onClose, announceOnOpen = false }) {
  const [, setLanguage] = (0, import_react5.useState)(document.documentElement.lang);
  (0, import_react5.useEffect)(() => {
    const observer = new MutationObserver(() => setLanguage(document.documentElement.lang));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    return () => observer.disconnect();
  }, []);
  const trackedCwd = (0, import_react5.useSyncExternalStore)(cwdTracker.subscribe, cwdTracker.getSnapshot);
  const cwd = fixedCwd ?? trackedCwd;
  const close = onClose ?? (controller === void 0 ? void 0 : () => controller.close());
  const panelId = (0, import_react5.useId)().replace(/:/g, "");
  const [surface, setSurface] = (0, import_react5.useState)("browse");
  const [tab, setTab] = (0, import_react5.useState)("project");
  const [query2, setQuery] = (0, import_react5.useState)("");
  const [statusFilter, setStatusFilter] = (0, import_react5.useState)("active");
  const [sectionFilter, setSectionFilter] = (0, import_react5.useState)("all");
  const [formOpen, setFormOpen] = (0, import_react5.useState)(false);
  const [draft, setDraft] = (0, import_react5.useState)();
  const [pendingRecord, setPendingRecord] = (0, import_react5.useState)(null);
  const [refreshKey, setRefreshKey] = (0, import_react5.useState)(0);
  const [project, setProject] = (0, import_react5.useState)(null);
  const [projects, setProjects] = (0, import_react5.useState)([]);
  const [loading, setLoading] = (0, import_react5.useState)(false);
  const [error, setError] = (0, import_react5.useState)(null);
  const [busy, setBusy] = (0, import_react5.useState)(false);
  const [diag, setDiag] = (0, import_react5.useState)(null);
  const [searchResults, setSearchResults] = (0, import_react5.useState)(null);
  const [hotMemory, setHotMemory] = (0, import_react5.useState)(null);
  const [expandedProjects, setExpandedProjects] = (0, import_react5.useState)({});
  const [projectLimit, setProjectLimit] = (0, import_react5.useState)(PROJECT_PAGE_SIZE);
  const q = query2.trim().toLowerCase();
  (0, import_react5.useEffect)(() => {
    let cancelled = false;
    setError(null);
    if (tab === "project") {
      if (cwd === "") {
        setProject(null);
        return void 0;
      }
      setLoading(true);
      api.project(cwd, { status: "all" }).then((value) => {
        if (!cancelled) setProject(value.project);
      }).catch((e) => {
        if (!cancelled) setError(e.message);
      }).finally(() => {
        if (!cancelled) setLoading(false);
      });
    } else {
      setLoading(true);
      api.global({ status: "all" }).then((value) => {
        if (!cancelled) setProjects(value.projects);
      }).catch((e) => {
        if (!cancelled) setError(e.message);
      }).finally(() => {
        if (!cancelled) setLoading(false);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [tab, cwd, refreshKey]);
  (0, import_react5.useEffect)(() => {
    let cancelled = false;
    api.diagnostics(cwd === "" ? void 0 : cwd).then((value) => {
      if (!cancelled) setDiag(value);
    }).catch(() => {
      if (!cancelled) setDiag(null);
    });
    if (cwd === "") {
      setHotMemory(null);
    } else {
      api.hotMemory(cwd).then((value) => {
        if (!cancelled) setHotMemory(value.hotMemory);
      }).catch(() => {
        if (!cancelled) setHotMemory(null);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [cwd, refreshKey]);
  (0, import_react5.useEffect)(() => {
    if (q === "") {
      setSearchResults(null);
      return void 0;
    }
    if (tab === "project" && cwd === "") {
      setSearchResults([]);
      return void 0;
    }
    let cancelled = false;
    setSearchResults(null);
    const timer = setTimeout(() => {
      const scope = tab === "project" ? "project" : "global";
      api.search({
        scope,
        path: tab === "project" && cwd !== "" ? cwd : void 0,
        query: q,
        status: statusFilter,
        section: sectionFilter === "all" ? void 0 : sectionFilter
      }).then((value) => {
        if (!cancelled) setSearchResults(value.results);
      }).catch((e) => {
        if (!cancelled) {
          setSearchResults([]);
          setError(e.message);
        }
      });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, tab, cwd, statusFilter, sectionFilter, refreshKey]);
  const reload = () => setRefreshKey((k) => k + 1);
  const onDelete = (entry, entryPath) => {
    if (!window.confirm(t("delete.confirm"))) return;
    setBusy(true);
    api.remove({ path: entryPath, id: entry.id }).then(() => reload()).catch((e) => setError(`${t("delete.failed")}: ${e.message}`)).finally(() => setBusy(false));
  };
  const onRecord = (payload, resolution, targetId) => {
    setBusy(true);
    const revision = pendingRecord?.result.candidates.find((candidate) => candidate.entry.id === targetId)?.revision;
    api.record({ path: cwd, ...payload, ...resolution !== void 0 ? { resolution } : {}, ...targetId !== void 0 ? { targetId } : {}, ...revision !== void 0 ? { expectedRevision: revision } : {} }).then((result) => {
      if (result.action === "needs-resolution") {
        setPendingRecord({ payload, result });
        return;
      }
      setPendingRecord(null);
      setDraft(void 0);
      setFormOpen(false);
      reload();
    }).catch((e) => {
      if (e instanceof MemoirApiError && e.status === 409) {
        setDraft(payload);
        setPendingRecord(null);
        reload();
        setError(t("health.recordConflict"));
      } else setError(`${t("record.failed")}: ${e.message}`);
    }).finally(() => setBusy(false));
  };
  const onUpdate = (entry, entryPath, patch) => {
    setBusy(true);
    api.update({ path: entryPath, id: entry.id, ...patch }).then(() => reload()).catch((e) => setError(`${t("update.failed")}: ${e.message}`)).finally(() => setBusy(false));
  };
  const projectEntries = (0, import_react5.useMemo)(
    () => project === null ? [] : filterEntries(project.entries, statusFilter, sectionFilter),
    [project, statusFilter, sectionFilter]
  );
  const globalGroups = (0, import_react5.useMemo)(
    () => buildProjectGroups(projects, statusFilter, sectionFilter),
    [projects, statusFilter, sectionFilter]
  );
  const rankedGlobalGroups = (0, import_react5.useMemo)(
    () => groupRankedResults(searchResults ?? [], projects),
    [searchResults, projects]
  );
  const displayedGlobalGroups = q === "" ? globalGroups : rankedGlobalGroups;
  const projectSignature = displayedGlobalGroups.map((group) => group.key).join("\n");
  const narrowingSignature = q === "" && statusFilter === "active" && sectionFilter === "all" ? "" : `${q}
${statusFilter}
${sectionFilter}
${projectSignature}`;
  (0, import_react5.useEffect)(() => {
    setProjectLimit(PROJECT_PAGE_SIZE);
  }, [tab, q, statusFilter, sectionFilter, refreshKey]);
  (0, import_react5.useEffect)(() => {
    if (tab !== "global" || narrowingSignature === "") return;
    setExpandedProjects((current) => {
      const next = { ...current };
      for (const group of displayedGlobalGroups) next[group.key] = true;
      return next;
    });
  }, [tab, narrowingSignature]);
  const setAllProjects = (open) => {
    setExpandedProjects((current) => {
      const next = { ...current };
      for (const group of displayedGlobalGroups) next[group.key] = open;
      return next;
    });
  };
  const onSurfaceKeyDown = (event, index) => {
    let nextIndex;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % PANEL_SURFACES.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + PANEL_SURFACES.length) % PANEL_SURFACES.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = PANEL_SURFACES.length - 1;
    if (nextIndex === void 0) return;
    event.preventDefault();
    const next = PANEL_SURFACES[nextIndex];
    setSurface(next.id);
    document.getElementById(`${panelId}-${next.id}-tab`)?.focus();
  };
  const headerSubtitle = surface === "browse" ? tab === "project" ? cwd === "" ? t("empty.workspace") : cwd : t("tab.global") : t(PANEL_SURFACES.find((item) => item.id === surface)?.label ?? "surface.browse");
  const visibleGlobalGroups = displayedGlobalGroups.slice(0, projectLimit);
  const listResetKey = `${tab}:${q}:${statusFilter}:${sectionFilter}:${refreshKey}`;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-panel", "data-dsh-plugin": "memoir", "data-dsh-part": "panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-header", "data-dsh-part": "header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-title", children: [
        t("panel.title"),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-subtitle", children: headerSubtitle })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", title: t("panel.refresh"), onClick: reload, children: "\u27F3" }),
      close === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", title: t("panel.close"), onClick: close, children: "\xD7" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(MemoirAbout, { t, announceOnOpen, settingsTarget: `${panelId}-settings-panel`, onSettings: () => {
      setSurface("settings");
      document.getElementById(`${panelId}-settings-tab`)?.focus();
    } }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("nav", { className: "memoir-surface-tabs", "data-dsh-part": "surface-tabs", role: "tablist", "aria-label": t("surface.navigation"), children: PANEL_SURFACES.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      "button",
      {
        type: "button",
        id: `${panelId}-${item.id}-tab`,
        className: "memoir-surface-tab",
        role: "tab",
        "aria-selected": surface === item.id,
        "aria-controls": `${panelId}-${item.id}-panel`,
        tabIndex: surface === item.id ? 0 : -1,
        "data-active": surface === item.id ? "true" : void 0,
        onClick: () => setSurface(item.id),
        onKeyDown: (event) => onSurfaceKeyDown(event, index),
        children: t(item.label)
      },
      item.id
    )) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-surface-stack", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
        "section",
        {
          id: `${panelId}-browse-panel`,
          className: "memoir-surface memoir-browse-surface",
          role: "tabpanel",
          "aria-labelledby": `${panelId}-browse-tab`,
          hidden: surface !== "browse",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-browse-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-tabs", "data-dsh-part": "tabs", role: "tablist", "aria-label": t("browse.scope"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-tab", role: "tab", "aria-selected": tab === "project", "data-active": tab === "project" ? "true" : void 0, onClick: () => setTab("project"), children: t("tab.project") }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-tab", role: "tab", "aria-selected": tab === "global", "data-active": tab === "global" ? "true" : void 0, onClick: () => setTab("global"), children: t("tab.global") })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-toolbar", "data-dsh-part": "toolbar", children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { className: "memoir-search", "aria-label": t("toolbar.search"), placeholder: t("toolbar.search"), value: query2, onChange: (e) => setQuery(e.target.value) }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "memoir-status-filter", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: t("filter.status") }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("select", { value: statusFilter, onChange: (e) => setStatusFilter(e.target.value), children: [
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "active", children: t("status.active") }),
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "all", children: t("filter.all") }),
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "superseded", children: t("status.superseded") }),
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "archived", children: t("status.archived") })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "memoir-status-filter", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: t("filter.section") }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("select", { value: sectionFilter, onChange: (e) => setSectionFilter(e.target.value), children: [
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "all", children: t("filter.all") }),
                    SECTION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: key, children: t("sections." + key) }, key))
                  ] })
                ] }),
                tab === "project" && cwd !== "" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-primary", onClick: () => {
                  setFormOpen((value) => !value);
                  setPendingRecord(null);
                }, children: formOpen ? t("toolbar.cancel") : t("toolbar.add") }) : null,
                tab === "global" && displayedGlobalGroups.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-project-actions", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => setAllProjects(true), children: t("project.expandAll") }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => setAllProjects(false), children: t("project.collapseAll") })
                ] }) : null
              ] }),
              error !== null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-error", role: "alert", children: error }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-surface-scroll memoir-scroll-region", "data-dsh-part": "browse-scroll", tabIndex: 0, "aria-label": t("surface.browse"), children: [
              formOpen && tab === "project" && cwd !== "" ? pendingRecord === null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(AddForm, { t, initial: draft, onSubmit: onRecord, onCancel: () => {
                setDraft(void 0);
                setFormOpen(false);
              } }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                SimilarityResolution,
                {
                  result: pendingRecord.result,
                  openSource,
                  t,
                  busy,
                  onResolve: (resolution, targetId) => onRecord(pendingRecord.payload, resolution, targetId),
                  onBack: () => {
                    setDraft(pendingRecord.payload);
                    setPendingRecord(null);
                  }
                }
              ) : null,
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-body", "aria-busy": loading || busy, children: loading ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty", children: "\u2026" }) : tab === "project" ? q !== "" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(RankedResults, { results: searchResults ?? [], pending: searchResults === null, t, openSource, onDelete, onUpdate }) : cwd === "" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-empty", children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-title", children: t("empty.workspace") }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-hint", children: t("empty.workspaceHint") })
              ] }) : projectEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-empty", children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-title", children: t("empty.project") }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-hint", children: t("empty.projectHint") })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SectionedEntries, { resetKey: listResetKey, entries: projectEntries, t, openSource, onDelete: (entry) => onDelete(entry, project?.path ?? cwd), onUpdate: (entry, patch) => onUpdate(entry, project?.path ?? cwd, patch) }) : q !== "" && searchResults === null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty", children: "\u2026" }) : displayedGlobalGroups.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-empty", children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-title", children: projects.length === 0 && q === "" ? t("empty.global") : t("empty.search") }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-hint", children: projects.length === 0 && q === "" ? t("empty.globalHint") : t("search.ranked") })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
                visibleGlobalGroups.map((group) => {
                  const open = expandedProjects[group.key] === true;
                  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    ProjectDisclosure,
                    {
                      project: group,
                      open,
                      t,
                      onToggle: () => setExpandedProjects((current) => ({ ...current, [group.key]: !open })),
                      children: "results" in group ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-ranked-note", children: t("search.ranked") }),
                        group.results.map((result) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(EntryCard, { entry: result.entry, score: result.score, t, openSource, onDelete: (entry) => onDelete(entry, group.path), onUpdate: (entry, patch) => onUpdate(entry, group.path, patch) }, result.entry.id))
                      ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SectionedEntries, { resetKey: `${listResetKey}:${group.key}`, entries: group.entries, t, openSource, onDelete: (entry) => onDelete(entry, group.path), onUpdate: (entry, patch) => onUpdate(entry, group.path, patch) })
                    },
                    group.key
                  );
                }),
                projectLimit < displayedGlobalGroups.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-load-more", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
                    t("pagination.projects"),
                    " ",
                    visibleGlobalGroups.length,
                    "/",
                    displayedGlobalGroups.length
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "memoir-iconbtn", onClick: () => setProjectLimit((value) => nextPageSize(value, displayedGlobalGroups.length, PROJECT_PAGE_SIZE)), children: t("pagination.more") })
                ] }) : null
              ] }) }),
              busy ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty memoir-busy", "aria-live": "polite", children: "\u2026" }) : null
            ] })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("section", { id: `${panelId}-settings-panel`, className: "memoir-surface", role: "tabpanel", "aria-labelledby": `${panelId}-settings-tab`, hidden: surface !== "settings", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-surface-scroll", "data-dsh-part": "settings-scroll", tabIndex: 0, "aria-label": t("surface.settings"), children: [
        surface === "settings" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(ScopeSettings, { api, cwd, sessionId, t }, JSON.stringify([cwd, sessionId, refreshKey])),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h3", { children: t("scope.global") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(MemoirSettingsPanel, { api, t, refreshKey, onChanged: reload, alwaysOpen: true })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("section", { id: `${panelId}-hot-memory-panel`, className: "memoir-surface", role: "tabpanel", "aria-labelledby": `${panelId}-hot-memory-tab`, hidden: surface !== "hot-memory", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-surface-scroll", "data-dsh-part": "hot-memory-scroll", tabIndex: 0, "aria-label": t("surface.hotMemory"), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-surface-card", "data-dsh-part": "hot-memory", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h3", { children: t("inspector.title") }),
        hotMemory === null || hotMemory.text === "" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty-title", children: t("inspector.empty") }) }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-surface-summary", children: [
            t("inspector.selected"),
            ": ",
            hotMemory.selected.length,
            "/",
            hotMemory.total,
            " \xB7 ~",
            hotMemory.estimatedTokens,
            " tokens"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("pre", { className: "memoir-inspector-body", children: hotMemory.text })
        ] })
      ] }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("section", { id: `${panelId}-health-panel`, className: "memoir-surface", role: "tabpanel", "aria-labelledby": `${panelId}-health-tab`, hidden: surface !== "health", children: surface === "health" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(HealthPanel, { api, cwd, t, openSource, onChanged: reload }, cwd) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("section", { id: `${panelId}-diagnostics-panel`, className: "memoir-surface", role: "tabpanel", "aria-labelledby": `${panelId}-diagnostics-tab`, hidden: surface !== "diagnostics", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-surface-scroll", "data-dsh-part": "diagnostics-scroll", tabIndex: 0, "aria-label": t("surface.diagnostics"), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-surface-card", "data-dsh-part": "diagnostics", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h3", { children: t("diag.title") }),
        diag === null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "memoir-empty", children: t("diag.unavailable") }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "memoir-diagnostics-body", children: [
          diag.maintenance ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { "data-dsh-part": "maintenance", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h4", { children: t("maintenance.title") }),
            Object.entries(diag.maintenance).map(([key, value]) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
              t(`maintenance.${key}`),
              ": ",
              value
            ] }, key))
          ] }) : null,
          diag.autoDistill ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h4", { children: t("distill.title") }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
              t("distill.worked"),
              ": ",
              diag.autoDistill.workedTurns,
              " \xB7 ",
              t("distill.agents"),
              ": ",
              diag.autoDistill.agents,
              "/1024"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { children: t("distill.note") }),
            Object.entries(diag.autoDistill.counts).map(([reason, count]) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
              t(`distill.${reason}`),
              ": ",
              count
            ] }, reason)),
            diag.autoDistill.writes ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { "data-dsh-part": "write-outcomes", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h4", { children: t("writes.title") }),
              Object.entries(diag.autoDistill.writes).map(([reason, count]) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
                t(`writes.${reason}`),
                ": ",
                count
              ] }, reason)),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { children: t("writes.note") })
            ] }) : null,
            diag.autoDistill.last ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
              t("distill.last"),
              ": ",
              t(`distill.${diag.autoDistill.last.outcome}`),
              " \xB7 ",
              new Date(diag.autoDistill.last.at).toLocaleString(),
              " \xB7 turn ",
              diag.autoDistill.last.turn
            ] }) : null
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            t("diag.revision"),
            ": ",
            diag.storeRevision,
            " \xB7 ",
            t("diag.snapshot"),
            ": ",
            diag.snapshotCount,
            "/",
            diag.snapshotMax
          ] }),
          diag.snapshotPersistence ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { "data-dsh-part": "snapshot-persistence", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h4", { children: t("snapshot.disk") }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
              t("snapshot.restored"),
              ": ",
              diag.snapshotPersistence.restored,
              " \xB7 ",
              t("snapshot.created"),
              ": ",
              diag.snapshotPersistence.created,
              " \xB7 ",
              t("snapshot.failures"),
              ": ",
              diag.snapshotPersistence.failures
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
              t("snapshot.last"),
              ": ",
              t(`snapshot.${diag.snapshotPersistence.lastStatus}`)
            ] }),
            diag.snapshotPersistence.lastError ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { role: "status", children: [
              t("snapshot.degraded"),
              " (",
              t(`snapshot.${diag.snapshotPersistence.lastError}`),
              ")"
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { children: t("snapshot.retention") })
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            t("diag.cache"),
            ": ",
            diag.cache.hits,
            "/",
            diag.cache.loads,
            " ",
            t("diag.hits"),
            " (",
            Math.round(diag.cache.hitRate * 100),
            "%) \xB7 ",
            t("diag.render"),
            ": ",
            Math.round(diag.cache.renderHitRate * 100),
            "%"
          ] }),
          diag.hotMemory !== null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            t("diag.hot"),
            ": ",
            diag.hotMemory.selected,
            "/",
            diag.hotMemory.total,
            " ",
            t("diag.items"),
            " \xB7 ~",
            diag.hotMemory.estimatedTokens,
            " tokens \xB7 ",
            t("diag.budget"),
            " ",
            diag.config.hotMemoryTokens,
            "/",
            diag.config.hotMemoryMaxTokens
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            t("diag.retrieval"),
            ": ",
            diag.retrieval.index === null ? "\u2014" : `${diag.retrieval.index.docs} ${t("diag.documents")} \xB7 ${diag.retrieval.index.terms} ${t("diag.terms")} \xB7 ${t("diag.epoch")} ${diag.retrieval.index.epoch}`
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            t("diag.qcache"),
            ": ",
            diag.retrieval.cache.hits,
            " ",
            t("diag.hits"),
            " / ",
            diag.retrieval.cache.misses,
            " ",
            t("diag.misses"),
            " (",
            Math.round(diag.retrieval.cache.hitRate * 100),
            "%) \xB7 ",
            diag.retrieval.cache.size,
            "/",
            diag.retrieval.cache.capacity,
            " \xB7 ",
            diag.retrieval.cache.evictions,
            " ",
            t("diag.evicted")
          ] }),
          diag.retrieval.lastQuery !== null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            t("diag.lastQuery"),
            ": ",
            diag.retrieval.lastQuery.latencyMs.toFixed(1),
            " ms \xB7 ",
            diag.retrieval.lastQuery.returned,
            "/",
            diag.retrieval.lastQuery.candidates,
            " ",
            t("diag.returned")
          ] }) : null,
          diag.snapshot !== null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            t("diag.snapshotInfo"),
            ": ",
            diag.snapshot.hash,
            " \xB7 ",
            t("diag.revision"),
            " ",
            diag.snapshot.storeRevision
          ] }) : null
        ] })
      ] }) }) })
    ] })
  ] });
}

// src/client/styles.ts
var PANEL_STYLE_SELECTOR = "style[data-dsh-memoir-style]";
function mountPanelStyles(target = document) {
  if (target.querySelector(PANEL_STYLE_SELECTOR) !== null) return () => {
  };
  const tag = target.createElement("style");
  tag.dataset.plugin = "dsh-memoir";
  tag.dataset.dshMemoirStyle = "";
  tag.textContent = PANEL_CSS;
  target.head.appendChild(tag);
  return () => tag.remove();
}
var PANEL_CSS = `
/* --- Native Web / Desktop slot surfaces ---------------------------------- */

.memoir-native-view,
.memoir-settings-section {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--dsw-alias-bg-base, var(--bg-panel, #ffffff));
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  font-family: var(--dsw-font-family, inherit);
}

.memoir-settings-section {
  /* Settings already owns a raised surface: do not repaint the chat base. */
  background: transparent;
}

.memoir-sidebar-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.memoir-sidebar-title svg { flex: 0 0 auto; }
.memoir-sidebar-view { container-type: inline-size; }
.memoir-sidebar-view .memoir-panel { padding: 12px; }
.memoir-sidebar-view .memoir-surface-tabs { flex-wrap: wrap; }
.memoir-sidebar-view .memoir-entry-actions { flex-wrap: wrap; }
.memoir-plugin-guide {
  flex: 0 0 auto;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l1, var(--border, rgba(128, 128, 128, .22)));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, transparent));
  color: var(--dsw-alias-label-primary, var(--text-primary, inherit));
  font-size: 12px;
}
.memoir-plugin-guide-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; }
.memoir-plugin-identity { overflow-wrap: anywhere; }
.memoir-plugin-identity span { font-weight: 400; color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c)); }
.memoir-about { margin-top: 4px; }
.memoir-announcement { margin-top: 6px; padding: 10px; border-top: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.22)); max-height: min(180px, 24dvh); overflow-y: auto; overscroll-behavior: contain; line-height: 1.5; }
.memoir-release-details summary { cursor: pointer; font-weight: 600; }
.memoir-release-details ol { padding-inline-start: 1.4em; margin-block: 6px; list-style: decimal; }
.memoir-release-details li { margin-block: 6px; }
.memoir-announcement p { margin: 6px 0; }
.memoir-announcement small { color: var(--dsw-alias-label-secondary, var(--text-secondary, #666)); }
.memoir-about summary { cursor: pointer; font-weight: 600; padding: 4px; }
.memoir-about summary:focus-visible,
.memoir-plugin-guide a:focus-visible,
.memoir-guide-settings:focus-visible { outline: 2px solid var(--accent, #5284e7); outline-offset: 3px; }
.memoir-about-body { display: grid; gap: 12px; padding: 10px 4px 4px; max-height: min(200px, 25dvh); overflow-y: auto; overscroll-behavior: contain; font-weight: 400; line-height: 1.65; overflow-wrap: anywhere; }
.memoir-about-body p { margin: 0; }
.memoir-about-body dl { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 6px 12px; margin: 0; }
.memoir-about-body dd { margin: 0; }
.memoir-about-links { display: flex; flex-wrap: wrap; gap: 8px 16px; }
.memoir-about-links a,
.memoir-guide-settings { color: var(--dsw-alias-interactive-primary, var(--accent, #5284e7)); text-decoration: underline; text-underline-offset: 3px; }
.memoir-guide-settings { border: 0; background: transparent; padding: 0; font: inherit; cursor: pointer; }
.memoir-about-note { color: var(--dsw-alias-label-secondary, var(--text-secondary, #666)); font-size: 12px; }
.memoir-plugin-settings { display: grid; gap: 12px; min-width: 0; color: var(--dsw-alias-label-primary, var(--text-primary, inherit)); font-family: var(--dsw-font-family, inherit); }
.memoir-plugin-settings .memoir-settings { margin: 0; }
@container (max-width: 420px) {
  .memoir-sidebar-view .memoir-panel { padding: 8px; }
  .memoir-sidebar-view .memoir-entry { padding: 12px; }
  .memoir-about-body dl { grid-template-columns: minmax(0, 1fr); }
}

/* --- center-column takeover (mirrors dsh-ssh / dsh-task-board) --------------- */

[data-pane='conversation'],
[class*='centerCol'] {
  position: relative;
}

[data-dsh-memoir-view] {
  display: none;
  position: absolute;
  inset: 0;
  z-index: 60;
  background: var(--dsw-alias-bg-base, var(--bg-panel, #ffffff));
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  font-family: var(--dsw-font-family, inherit);
}

/* The center column is single-occupant; the :not() guards keep the sibling
   panels (task board / ssh) from fighting over visibility. */
html[data-dsh-memoir-active]:not([data-dsh-ssh-active]):not([data-dsh-taskboard-active]) [data-dsh-memoir-view] {
  display: flex;
  flex-direction: column;
}
html[data-dsh-memoir-active]:not([data-dsh-ssh-active]):not([data-dsh-taskboard-active]) [data-pane='conversation'] > :not([data-dsh-memoir-view]),
html[data-dsh-memoir-active]:not([data-dsh-ssh-active]):not([data-dsh-taskboard-active]) [class*='centerCol'] > :not([data-dsh-memoir-view]) {
  display: none !important;
}

/* --- panel frame: same shell as dsh-ssh .panel / dsh-task-board .board ------ */

.memoir-panel {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 14px 16px 16px;
  gap: 10px;
  background: var(--dsw-alias-bg-base, var(--bg-panel, #ffffff));
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  font-family: var(--dsw-font-family, inherit);
  overflow: hidden;
}

.memoir-settings-section .memoir-panel {
  padding: 12px 16px 16px;
  background: transparent;
}
.memoir-panel *,
.memoir-panel *::before,
.memoir-panel *::after {
  box-sizing: border-box;
}

.memoir-header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
  padding: 0;
}
.memoir-title {
  flex: 1;
  min-width: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  line-height: 1.25;
}
.memoir-subtitle {
  font-size: 12px;
  font-weight: 400;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  margin-top: 6px;
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Stable secondary navigation: browsing, settings, Hot Memory and diagnostics
   never compete for vertical position in one long document. */
.memoir-surface-tabs {
  display: flex;
  flex: none;
  gap: 4px;
  min-width: 0;
  padding: 3px;
  overflow-x: auto;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .1));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, rgba(0, 0, 0, .02)));
  scrollbar-width: none;
}
.memoir-surface-tabs::-webkit-scrollbar {
  display: none;
}
.memoir-surface-tab {
  flex: 0 0 auto;
  min-height: 34px;
  padding: 5px 12px;
  border: 0;
  border-radius: 7px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  background: transparent;
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
  white-space: nowrap;
}
.memoir-surface-tab:hover {
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .06));
}
.memoir-surface-tab[data-active='true'] {
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  background: var(--dsw-alias-bg-base, var(--bg-panel, #ffffff));
  box-shadow: 0 1px 3px rgba(0, 0, 0, .08);
  font-weight: 600;
}
.memoir-surface-stack,
.memoir-surface {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.memoir-surface[hidden] {
  display: none;
}
.memoir-browse-head {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.memoir-surface-scroll {
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: 4px 2px 20px 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}
.memoir-native-view:not(.memoir-sidebar-view) .memoir-surface-scroll {
  padding-bottom: calc(var(--dsh-composer-height, 112px) + 16px);
  scroll-padding-bottom: calc(var(--dsh-composer-height, 112px) + 16px);
}

/* Header icon controls: square ghost icons (dsh-ssh / dsh-task-board iconButton). */
.memoir-header .memoir-iconbtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  cursor: pointer;
  font-size: 13px;
}
.memoir-header .memoir-iconbtn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .06));
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
}

/* --- tab bar: dsh-ssh tabBar / tab ------------------------------------------- */

.memoir-tabs {
  display: flex;
  gap: 2px;
  flex: none;
  padding: 0;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .1));
}
.memoir-tab {
  padding: 7px 14px;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  border-radius: 6px 6px 0 0;
  cursor: pointer;
  white-space: nowrap;
}
.memoir-tab:hover {
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .06));
}
.memoir-tab[data-active='true'] {
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  font-weight: 600;
  border-bottom-color: var(--dsw-alias-state-business-primary, #2563eb);
}

/* --- toolbar / controls ------------------------------------------------------- */

.memoir-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  flex: none;
  padding: 0;
}
.memoir-project-actions {
  display: inline-flex;
  gap: 6px;
}
.memoir-search {
  flex: 1 1 200px;
  min-width: 120px;
  padding: 6px 10px;
  font-size: 13px;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  background: var(--dsw-specific-input-major, var(--bg-card, rgba(0, 0, 0, .02)));
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .15));
  border-radius: 8px;
  outline: none;
}
.memoir-search::placeholder {
  color: var(--dsw-alias-label-tertiary, rgba(0, 0, 0, .45));
}
.memoir-status-filter {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #6b7280));
  white-space: nowrap;
}
.memoir-status-filter select {
  max-width: 110px;
  padding: 6px 8px;
  font-size: 13px;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  background: var(--dsw-specific-input-major, var(--bg-card, rgba(0, 0, 0, .02)));
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .15));
  border-radius: 8px;
  outline: none;
}
.memoir-search:focus,
.memoir-status-filter select:focus {
  border-color: var(--dsw-alias-state-business-primary, #2563eb);
}

/* --- buttons: web-ui family button language ---------------------------------- */

.memoir-primary {
  border: none;
  border-radius: 8px;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary-foreground, #ffffff);
  background: var(--dsw-alias-button-info-fill, #2563eb);
  cursor: pointer;
  white-space: nowrap;
}
.memoir-primary:hover:not(:disabled) {
  background: var(--dsw-alias-button-info-hover, #1d4ed8);
}
.memoir-primary:disabled {
  opacity: .5;
  cursor: default;
}
.memoir-iconbtn {
  padding: 5px 12px;
  font-size: 12px;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  background: transparent;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .15));
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
}
.memoir-iconbtn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .06));
}
.memoir-iconbtn:disabled {
  opacity: .45;
  cursor: default;
}

/* --- body / lists ------------------------------------------------------------- */

.memoir-scroll-region {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}
.memoir-body {
  min-height: 0;
  padding: 4px 0 16px;
}
.memoir-surface-scroll > .memoir-form,
.memoir-surface-scroll > .memoir-similarity {
  margin-bottom: 10px;
}
.memoir-load-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px 0 14px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  font-size: 11px;
}
.memoir-section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 12px 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
}
.memoir-count {
  font-weight: 400;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
}

/* Entry cards: dsh-skill-explorer .skill / dsh-task-board .card surfaces. */
.memoir-entry {
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .08));
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 12px;
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, rgba(127, 127, 127, .04)));
}
.memoir-entry-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  margin-bottom: 10px;
}
.memoir-chip {
  display: inline-block;
  padding: 1px 8px;
  font-size: 11px;
  line-height: 1.6;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #6b7280));
  background: transparent;
  white-space: nowrap;
}
.memoir-tag {
  /* Tags are metadata, not success alerts. */
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #6b7280));
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, .06));
}
.memoir-source {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
}
.memoir-source-link,
.memoir-source-copy {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-state-business-primary, #2563eb);
  font: inherit;
  cursor: pointer;
  padding: 0;
}
.memoir-source-link {
  max-width: 230px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.memoir-source-link:hover,
.memoir-source-copy:hover {
  text-decoration: underline;
}
.memoir-source-copy {
  min-width: 18px;
}
.memoir-score {
  float: right;
  display: inline-block;
  padding: 1px 8px;
  font-size: 10px;
  line-height: 1.6;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-state-business-primary, #2563eb);
  color: var(--dsw-alias-state-business-primary, #2563eb);
  background: transparent;
  opacity: .8;
}
.memoir-entry-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  margin-bottom: 6px;
  overflow-wrap: anywhere;
}
.memoir-entry-content {
  font-size: 13px;
  line-height: 1.7;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  white-space: pre-wrap;
  word-break: break-word;
}
.memoir-entry-content[data-collapsible='true']:not([data-expanded='true']) {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 6;
}
.memoir-content-toggle {
  margin-top: 5px;
  padding: 1px 0;
  border: 0;
  color: var(--dsw-alias-state-business-primary, #2563eb);
  background: transparent;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.memoir-content-toggle:hover {
  text-decoration: underline;
}
.memoir-entry-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 24px 12px 0;
}
.memoir-delete {
  float: right;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  cursor: pointer;
  border-radius: 6px;
  padding: 2px 6px;
  font-size: 12px;
}
.memoir-delete:hover {
  color: var(--dsw-alias-state-error-primary, #dc2626);
  background: var(--dsw-alias-state-error-secondary, rgba(220, 38, 38, .12));
}

/* Project cards (global tab + ranked grouped results). */
.memoir-project-card {
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .1));
  border-radius: 10px;
  padding: 0;
  margin-bottom: 12px;
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, rgba(0, 0, 0, .02)));
  overflow: clip;
}
.memoir-project-toggle {
  appearance: none;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  padding: 11px 12px;
  border: 0;
  color: inherit;
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.memoir-project-toggle:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .04));
}
.memoir-project-chevron {
  flex: none;
  margin-top: 1px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  font-size: 18px;
  line-height: 1;
  transition: transform 120ms ease;
}
.memoir-project-card[data-expanded='true'] .memoir-project-chevron {
  transform: rotate(90deg);
}
.memoir-project-heading {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.memoir-project-body {
  padding: 0 12px 10px 30px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .08));
}
.memoir-project-head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
}
.memoir-project-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
}
.memoir-project-path {
  flex: 1;
  min-width: 120px;
  font-size: 10px;
  color: var(--dsw-alias-label-tertiary, rgba(0, 0, 0, .5));
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.memoir-project-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 12px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
}

/* Empty / status / error. */
.memoir-empty {
  padding: 28px 12px;
  text-align: center;
  font-size: 12.5px;
  color: var(--dsw-alias-label-tertiary, rgba(0, 0, 0, .5));
}
.memoir-empty-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  margin-bottom: 6px;
}
.memoir-empty-hint {
  font-size: 12px;
}
.memoir-error {
  padding: 0;
  font-size: 12px;
  color: var(--dsw-alias-state-error-primary, #dc2626);
}

/* --- forms ------------------------------------------------------------------- */

.memoir-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  margin: 0;
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, rgba(0, 0, 0, .02)));
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .1));
  border-radius: 10px;
}
.memoir-form-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.memoir-field {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.memoir-field label {
  font-size: 12px;
  font-weight: 600;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #5f6672));
}
.memoir-field small {
  font-size: 10px;
  color: var(--dsw-alias-label-tertiary, rgba(0, 0, 0, .55));
  line-height: 1.35;
}
.memoir-field input,
.memoir-field select,
.memoir-field textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 7px 10px;
  font-size: 13px;
  font-family: inherit;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  background: var(--dsw-specific-input-major, var(--bg-card, rgba(0, 0, 0, .02)));
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .15));
  border-radius: 8px;
  outline: none;
}
.memoir-field select {
  height: 30px;
  padding: 0 8px;
}
.memoir-field textarea {
  min-height: 72px;
  resize: vertical;
}
.memoir-field input:focus,
.memoir-field select:focus,
.memoir-field textarea:focus {
  border-color: var(--dsw-alias-state-business-primary, #2563eb);
}
.memoir-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

/* --- similar-memory resolution --------------------------------------------- */

.memoir-similarity {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--dsw-alias-state-warn-tertiary, rgba(217, 119, 6, .4));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, rgba(0, 0, 0, .02)));
}
.memoir-similarity-title {
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  font-size: 13px;
  font-weight: 600;
}
.memoir-similarity-candidate {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .12));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-3, var(--bg-panel, #ffffff));
}
.memoir-similarity-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 12.5px;
}
.memoir-similarity-head strong {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.memoir-similarity-duplicate {
  color: var(--dsw-alias-state-warn-primary, #b45309);
}
.memoir-similarity-conflict {
  color: var(--dsw-alias-state-error-primary, #dc2626);
}
.memoir-score-static,
.memoir-similarity-components,
.memoir-similarity-content {
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #6b7280));
  font-size: 11px;
}
.memoir-similarity-content {
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
}
.memoir-similarity-reasons {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.memoir-similarity-footer {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

/* --- settings (panel + Settings page card) ----------------------------------- */

.memoir-settings {
  margin: 0;
  border-top: 1px solid var(--dsw-alias-separator-primary, rgba(0, 0, 0, .1));
  padding-top: 8px;
  flex: none;
}
.memoir-settings-slot {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .12));
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-3, var(--bg-card, rgba(0, 0, 0, .02)));
  transition: border-color .16s, background .16s;
}
.memoir-settings-slot:hover {
  border-color: var(--dsw-alias-label-dimmed, rgba(0, 0, 0, .28));
}
.memoir-settings-slot-open {
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, rgba(0, 0, 0, .03)));
  border-color: var(--dsw-alias-label-dimmed, rgba(0, 0, 0, .28));
}
.memoir-settings-slot-header {
  appearance: none;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 14px 16px;
  color: inherit;
  background: transparent;
  border: 0;
  border-radius: 12px;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.memoir-settings-slot-header:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, var(--dsw-alias-state-business-primary, #2563eb));
  outline-offset: -2px;
}
.memoir-settings-slot-headtext {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.memoir-settings-slot-name {
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
}
.memoir-settings-slot-description {
  color: var(--dsw-alias-label-tertiary, var(--text-secondary, #8a8f9c));
  font-size: 13px;
  line-height: 1.5;
}
.memoir-settings-slot-chevron {
  flex: none;
  color: var(--dsw-alias-label-tertiary, var(--text-secondary, #8a8f9c));
  transition: transform .16s;
}
.memoir-settings-slot-chevron-open {
  transform: rotate(180deg);
}
.memoir-settings-slot-body {
  margin: 0 16px;
  padding-bottom: 8px;
  border-top: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .12));
}
.memoir-settings-slot .memoir-settings {
  margin: 0;
  padding: 0;
  border-top: none;
}
.memoir-settings-slot .memoir-settings-body {
  margin: 0;
  padding: 12px 0 4px;
  border: none;
  border-radius: 0;
  background: transparent;
  max-height: none;
}
.memoir-settings-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 7px;
  padding: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .1));
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, rgba(0, 0, 0, .02)));
}
.memoir-settings-description,
.memoir-settings-note,
.memoir-settings-source {
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  line-height: 1.45;
}
.memoir-settings-group-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  margin-top: 2px;
}
.memoir-settings-switch {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  cursor: pointer;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
}
.memoir-settings-switch input {
  margin-top: 3px;
  accent-color: var(--dsw-alias-state-business-primary, #2563eb);
}
.memoir-settings-switch span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.memoir-settings-switch small,
.memoir-settings-grid small {
  font-size: 10px;
  color: var(--dsw-alias-label-tertiary, rgba(0, 0, 0, .55));
  line-height: 1.35;
}
.memoir-settings-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: 12px;
}
.memoir-settings-grid .memoir-field {
  min-width: 0;
}
.memoir-settings-grid .memoir-field > span {
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #6b7280));
}
.memoir-settings-feedback {
  padding: 0;
}
.memoir-settings-success {
  font-size: 12px;
  color: var(--dsw-alias-state-success-primary, #15803d);
}
.memoir-surface .memoir-settings {
  margin: 0;
  padding: 0;
  border-top: 0;
}
.memoir-surface .memoir-settings-body {
  margin-top: 0;
}
.memoir-surface .memoir-settings-body > .memoir-form-actions {
  /* Normal flow avoids painting actions over fields above composer padding. */
  flex-wrap: wrap;
  padding-top: 10px;
}
@media (max-width: 760px) {
  .memoir-settings-grid {
    grid-template-columns: 1fr;
  }
}

/* --- hot memory inspector / diagnostics -------------------------------------- */

.memoir-inspector,
.memoir-diagnostics {
  margin: 0;
  border-top: 1px solid var(--dsw-alias-separator-primary, rgba(0, 0, 0, .1));
  padding-top: 8px;
  flex: none;
}
.memoir-diagnostics-toggle {
  border: none;
  background: transparent;
  color: var(--dsw-alias-state-business-primary, #2563eb);
  cursor: pointer;
  font-size: 12px;
  padding: 2px 0;
  text-align: left;
}
.memoir-diagnostics-toggle:hover {
  text-decoration: underline;
}
.memoir-inspector-body {
  font-size: 11.5px;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  margin: 6px 0 0;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, .1));
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, rgba(0, 0, 0, .02)));
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  max-height: none;
  overflow: visible;
}
.memoir-diagnostics-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: 6px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
}
.memoir-surface-card {
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .1));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--bg-card, rgba(0, 0, 0, .02)));
}
.memoir-surface-card h3 {
  margin: 0 0 8px;
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  font-size: 14px;
}
.memoir-surface-summary {
  margin-bottom: 8px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  font-size: 11px;
}
.memoir-surface-card .memoir-inspector-body {
  margin-top: 0;
}

/* --- sidebar entry row (plain DOM, matches the web-ui family rows) ------------- */

.memoir-entry-row {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 36px;
  padding: 0 10px;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: var(--dsw-alias-label-secondary, var(--text-secondary, #8a8f9c));
  cursor: pointer;
  font-size: 13px;
  white-space: nowrap;
  text-align: left;
}
.memoir-entry-row:hover {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-specific-sidebar-nav-item-hover, rgba(0, 0, 0, .06)));
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
}
.memoir-entry-row[data-active='true'] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-specific-sidebar-nav-item-active, rgba(0, 0, 0, .08)));
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  font-weight: 600;
}
.memoir-entry-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
}
.memoir-entry-icon svg {
  display: block;
  width: 18px;
  height: 18px;
}
.memoir-entry-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Collapsed rail: exact dsh-web-ui-all 0.3.x family geometry. */
[data-dsh-frame][data-sidebar-collapsed] [data-dsh-memoir-entry].memoir-entry-row,
[data-sidebar-collapsed] [data-dsh-memoir-entry].memoir-entry-row {
  border-radius: 50%;
  justify-content: center;
  padding: 0;
  width: 36px;
  height: 36px;
  margin: 0 auto 12px;
}
[data-dsh-frame][data-sidebar-collapsed] [data-dsh-memoir-entry] .memoir-entry-label,
[data-sidebar-collapsed] [data-dsh-memoir-entry] .memoir-entry-label {
  display: none;
}

/* --- focus / motion (web-ui family polish) ------------------------------------ */

.memoir-tab:focus-visible,
.memoir-surface-tab:focus-visible,
.memoir-search:focus-visible,
.memoir-primary:focus-visible,
.memoir-iconbtn:focus-visible,
.memoir-delete:focus-visible,
.memoir-status-filter select:focus-visible,
.memoir-diagnostics-toggle:focus-visible,
.memoir-project-toggle:focus-visible,
.memoir-content-toggle:focus-visible,
.memoir-field input:focus-visible,
.memoir-field select:focus-visible,
.memoir-field textarea:focus-visible,
.memoir-entry-row:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, #2563eb);
  outline-offset: 2px;
}
.memoir-tab,
.memoir-surface-tab,
.memoir-search,
.memoir-primary,
.memoir-iconbtn,
.memoir-delete,
.memoir-status-filter select,
.memoir-diagnostics-toggle,
.memoir-project-toggle,
.memoir-content-toggle,
.memoir-field input,
.memoir-field select,
.memoir-field textarea,
.memoir-entry-row {
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease, outline-color 120ms ease;
}
@media (prefers-reduced-motion: reduce) {
  .memoir-tab,
  .memoir-surface-tab,
  .memoir-search,
  .memoir-primary,
  .memoir-iconbtn,
  .memoir-delete,
  .memoir-status-filter select,
  .memoir-diagnostics-toggle,
  .memoir-project-toggle,
  .memoir-content-toggle,
  .memoir-field input,
  .memoir-field select,
  .memoir-field textarea,
  .memoir-entry-row {
    transition: none;
  }
}

@media (max-width: 640px) {
  .memoir-panel,
  .memoir-settings-section .memoir-panel {
    padding: 10px 10px 12px;
    gap: 8px;
  }
  .memoir-toolbar {
    align-items: stretch;
  }
  .memoir-search {
    flex: 1 0 100%;
  }
  .memoir-status-filter {
    flex: 1;
  }
  .memoir-status-filter select {
    flex: 1;
    max-width: none;
  }
  .memoir-project-actions {
    width: 100%;
  }
  .memoir-project-body {
    padding-left: 12px;
  }
}

/* Dark fallback only when the dsw tokens are absent (standalone shells);
   with web-ui-all installed the --dsw-alias-* palette already applies. */
body[data-ds-dark-theme] [data-dsh-memoir-view] {
  background: var(--dsw-alias-bg-base, #16181d);
  color: var(--dsw-alias-label-primary, #e6e6e6);
}
`;

// src/client/native-navigation.ts
function mainWorkspaceCwd(snapshot) {
  const main = Object.values(snapshot.byId).filter((session) => (session.retainedBy.mainView ?? 0) > 0);
  return main.length === 1 ? main[0].cwd ?? "" : "";
}
function mainSessionId(snapshot) {
  const main = Object.entries(snapshot.byId).filter(([, session]) => (session.retainedBy.mainView ?? 0) > 0);
  return main.length === 1 ? main[0][0] : void 0;
}

// src/client/sidebar.tsx
var import_react6 = require("react");
var import_jsx_runtime6 = require("react/jsx-runtime");
var SIDEBAR_ID = "dsh-memoir";
function MemoirIcon({ size = 20, className }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("svg", { width: size, height: size, className, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.75", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15" }) });
}
function SidebarMemoir({ api, ctx, t, sessionId, useSessions, useTabInfo }) {
  const cwd = useSessions((snapshot) => snapshot.byId[sessionId]?.cwd ?? "");
  const { tab } = useTabInfo();
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "memoir-native-view memoir-sidebar-view", "data-dsh-plugin": "memoir", "data-dsh-part": "sidebar-view", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
    MemoirPanel,
    {
      api,
      cwd,
      t,
      onClose: () => tab.actions.close(),
      openSource: (id) => ctx.uiWorkspace.openSession(id)
    },
    sessionId
  ) });
}
function SidebarTitle({ t }) {
  const [, refresh] = (0, import_react6.useState)(0);
  (0, import_react6.useEffect)(() => {
    const observer = new MutationObserver(() => refresh((value) => value + 1));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    return () => observer.disconnect();
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "memoir-sidebar-title", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(MemoirIcon, { size: 16 }),
    t("entry.label")
  ] });
}
function watchSidebar(ctx, api, t, updates) {
  const pending = ctx.inject(["sidebarRightTabs"], (sidebarCtx) => {
    sidebarCtx.effect(() => {
      const owned = [];
      const cleanup = () => {
        for (const dispose of owned.splice(0).reverse()) dispose();
      };
      try {
        owned.push(sidebarCtx.sidebarRightTabs.register({
          id: SIDEBAR_ID,
          kind: SIDEBAR_ID,
          keepMounted: true,
          title: () => t("entry.label"),
          guide: [{ id: SIDEBAR_ID, order: 30, title: () => t("entry.label"), description: () => t("sidebar.description"), icon: MemoirIcon }]
        }));
        owned.push(sidebarCtx.slots.inject("sidebar.right.pane.tab", () => sidebarCtx.slots.register({
          name: "sidebar.right.pane.tab",
          key: SIDEBAR_ID
        }, (props) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(UpdateContext.Provider, { value: updates ?? null, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(SidebarMemoir, { ...props, api, ctx: sidebarCtx, t }) }))));
        owned.push(sidebarCtx.slots.inject("sidebar.right.pane.tab.title", () => sidebarCtx.slots.register({
          name: "sidebar.right.pane.tab.title",
          key: SIDEBAR_ID
        }, () => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(SidebarTitle, { t }))));
      } catch {
        cleanup();
        sidebarCtx.logger.warn("dsh-memoir: optional sidebar registration unavailable; Conversation and Settings remain active");
      }
      return cleanup;
    }, "dsh-memoir: optional sidebar registration");
  });
  return () => pending.dispose();
}

// src/client/plugin-settings.tsx
var import_react7 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
function PluginSettings({ api, t }) {
  const [revision, refresh] = (0, import_react7.useState)(0);
  const [, languageChanged] = (0, import_react7.useState)(0);
  (0, import_react7.useEffect)(() => {
    const observer = new MutationObserver(() => languageChanged((value) => value + 1));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    return () => observer.disconnect();
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "memoir-plugin-settings", "data-dsh-plugin": "memoir", "data-dsh-part": "plugin-settings", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MemoirAbout, { t }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h3", { children: t("scope.global") }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { children: t("scope.hint") }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(MemoirSettingsPanel, { api, t, refreshKey: revision, onChanged: () => refresh((value) => value + 1), alwaysOpen: true })
  ] });
}
function watchPluginSettings(ctx, api, t, updates) {
  return ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
    name: "plugins.bundle.config",
    key: "dsh-memoir"
  }, ({ view }) => view === "summary" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(import_jsx_runtime7.Fragment, { children: t("sidebar.description") }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(UpdateContext.Provider, { value: updates, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(PluginSettings, { api, t }) })));
}

// src/client/index.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
var inject = ["uiWorkspace", "slots"];
function MemoirMainView({ useSessions, api, ctx, t }) {
  const cwd = useSessions(mainWorkspaceCwd);
  const sessionId = useSessions(mainSessionId);
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "memoir-native-view", "data-dsh-plugin": "memoir", "data-dsh-part": "main-view", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(MemoirPanel, { sessionId, api, cwd, t, announceOnOpen: true, openSource: (id) => ctx.uiWorkspace.openSession(id) }, cwd) });
}
function MemoirMainIcon({ size = 20 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15" }) });
}
function ConversationMemoirView({
  api,
  ctx,
  t,
  sessionId,
  useSessions,
  viewRequest,
  completeViewRequest
}) {
  const cwd = useSessions((snapshot) => snapshot.byId[sessionId]?.cwd ?? "");
  (0, import_react8.useEffect)(() => {
    if (viewRequest?.view === "memoir") completeViewRequest();
  }, [viewRequest, completeViewRequest]);
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
    "div",
    {
      className: "memoir-native-view",
      "data-dsh-plugin": "memoir",
      "data-dsh-part": "conversation-view",
      "data-conversation-composer-overlay": "",
      children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        MemoirPanel,
        {
          api,
          cwd,
          sessionId,
          t,
          announceOnOpen: true,
          openSource: (sourceSessionId) => {
            ctx.uiWorkspace.openSession(sourceSessionId);
          }
        }
      )
    }
  );
}
function SettingsMemoirSection({
  api,
  ctx,
  t,
  close,
  useSessions
}) {
  const cwd = useSessions(mainWorkspaceCwd);
  const sessionId = useSessions(mainSessionId);
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "memoir-settings-section", "data-dsh-plugin": "memoir", "data-dsh-part": "settings-section", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
    MemoirPanel,
    {
      api,
      cwd,
      sessionId,
      t,
      onClose: close,
      openSource: (sourceSessionId) => {
        close();
        ctx.uiWorkspace.openSession(sourceSessionId);
      }
    }
  ) });
}
function apply(rawCtx) {
  const ctx = rawCtx;
  const api = new MemoirApi();
  const t = makeT(document);
  const updates = createPluginUpdates(ctx);
  ctx.effect(() => mountPanelStyles(), "dsh-memoir: native alpha styles");
  ctx.effect(() => watchSidebar(ctx, api, t, updates), "dsh-memoir: optional sidebar");
  ctx.effect(() => watchPluginSettings(ctx, api, t, updates), "dsh-memoir: optional plugin settings");
  ctx.effect(() => {
    let disposers = [];
    const register = () => {
      for (const dispose of disposers.splice(0)) dispose();
      disposers = [
        ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: "memoir" }, (props) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(UpdateContext.Provider, { value: updates, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(MemoirMainView, { ...props, api, ctx, t }) }))),
        ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: "memoir", order: 20, label: () => t("entry.label") }, MemoirMainIcon)),
        ctx.slots.inject("conversation.view", () => ctx.slots.register({
          name: "conversation.view",
          id: "memoir",
          order: 20,
          label: () => t("entry.label")
        }, (props) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(UpdateContext.Provider, { value: updates, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(ConversationMemoirView, { ...props, api, ctx, t }) }))),
        ctx.slots.inject("settings.section", () => ctx.slots.register({
          name: "settings.section",
          id: "memoir",
          order: 25,
          label: () => t("entry.label")
        }, (props) => /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(UpdateContext.Provider, { value: updates, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(SettingsMemoirSection, { ...props, api, ctx, t }) })))
      ];
    };
    register();
    const observer = new MutationObserver(register);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    return () => {
      observer.disconnect();
      for (const dispose of disposers.splice(0)) dispose();
    };
  }, "dsh-memoir: native alpha slots");
}
return module.exports;
} });
//# sourceMappingURL=client.js.map
