# Changelog

本文件记录 dsh-memoir 每个已发布版本的主要变化。历史版本条目依据对应 Git tag、release 注释和版本提交整理。

## [0.11.2] - 2026-12-27

### 中文

- 新增 DSH `0.4.0-rc.1` 支持，保留此前的兼容范围。新增声明覆盖同一 0.4.0 发行线的后续 RC 和正式版，目前实测到 RC.1。历史日志修复仍不支持该宿主。
- 更新官方 SDK 测试，兼容新的 Agent 创建接口。

### English

- Added DSH `0.4.0-rc.1` support while retaining previous hosts. The range admits later 0.4.0 RCs and the final 0.4.0 release. Only RC.1 has been tested in this range. Legacy log repair remains unavailable on this host.
- Updated SDK tests to exercise the new Agent creation API.

## [0.11.1] - 2026-12-25

### 中文

- 新增 DSH `0.4.0-alpha.1` 支持，保留原有宿主版本兼容性。记忆与项目设置继续沿用。该宿主暂不支持历史日志修复。
- α1 需要 Node.js `^24.22.3 || >=26.13.1`。后续预览版需另行验证。已验证官方安装兼容检查、SQLite 和压缩 JSONL 会话重开。

### English

- Adds support for DSH `0.4.0-alpha.1` and retains previously supported hosts. Existing memories and settings carry over. Legacy log repair remains unavailable on this host.
- Alpha.1 requires Node.js `^24.22.3 || >=26.13.1`. Later previews require separate verification. Verified official compatibility checks and cold reopens for SQLite and compressed JSONL sessions.

## [0.11.0] - 2026-12-23

### 中文

- **延续上次的工作。** Hot Memory 和召回结果显示稳定 ID。助手可以用 `memoir_read(id)` 核对当前项目的活跃记忆，通过 `memoir_update` 补充进度。规则发生变化时，可用 `supersedes` 保留旧结论及来源。同样的事实建议跳过，适用环境不同的规则可以并存。
- **整理已有记录。** 打开「记忆 → 记忆体检」检查疑似重复、冲突和至少 90 天未更新的条目。检查只读。核对正文与来源后，可逐条编辑、归档、保留一条并替代另一条，或暂时忽略。弱相关建议不阻止新增。
- **防止并发覆盖。** 确认相似候选时，`update` 和 `supersede` 需回传候选的 `expectedRevision`。如果目标已变化，重新读取并确认。体检同时核对保留项和替代目标，阻止自我替代和循环关系。
- **检查维护效果。** 诊断页增加当前进程内的新增、更新、替代、冲突和蒸馏统计。工具与蒸馏指引支持中、英、德、俄四种语言。现有项目设置和记忆继续可用。
- 已验证 DSH `0.3.0-rc.4`。升级后重新加载对应宿主，新会话使用带 ID 的记忆快照。旧会话的冻结前缀保持不变。历史日志修复工具仍不支持 0.3.0 系列。

### English

- **Continue across sessions.** Hot Memory and recall results include stable IDs. Assistants can check an active project entry with `memoir_read(id)`, extend it with `memoir_update`, or use `supersedes` to preserve the history of a changed decision. Guidance distinguishes repeated facts from rules that apply to different environments.
- **Review your records.** Open Memory → Memory health for a read-only scan of possible duplicates, conflicts and records unchanged for at least 90 days. Compare text and sources before editing, archiving, keeping one and superseding the other, or dismissing a suggestion. Weak matches do not block saves.
- **Prevent stale writes.** Clients resolving a candidate with `update` or `supersede` must return its `expectedRevision`. Read and confirm again after a conflict. Health actions check both records and reject self-replacement and cycles.
- **Measure maintenance.** Diagnostics include process-local write, conflict and distillation counters. Agent guidance is available in Chinese, English, German and Russian. Existing project settings and records carry over.
- Verified on DSH `0.3.0-rc.4`. Reload the host and open a new session for ID-bearing snapshots. Frozen prefixes in existing sessions stay unchanged. Legacy log recovery remains unavailable on 0.3.0.

## [0.10.1] - 2026-12-14

### 中文

- 修正 DSH 兼容性声明。已验证 `0.3.0-rc.1` 和 `0.3.0-rc.2`，同一发行线的后续 RC 及 `0.3.0` 正式版可通过版本检查。保留此前支持的宿主版本。
- 从 0.10.0 升级即可解除 RC.2 的版本拦截，项目和会话开关、记忆与快照保持不变。旧日志修复工具仍不支持 0.3.0 系列。
- 官方安装器读取顶层 `engines.dsh`。新增版本边界回归测试，避免因逐个枚举 RC 而拒绝升级。范围止于 `0.3.1-0` 之前，未来版本仍需实际验证。

### English

- Corrects the DSH compatibility declaration. Tested on `0.3.0-rc.1` and `0.3.0-rc.2`. Later RCs in this line and the final `0.3.0` release pass the version check. Previously supported hosts remain supported.
- Upgrade from 0.10.0 to clear the RC.2 version block. Project and session settings, memories and snapshots are unchanged. Legacy log repair remains unavailable on 0.3.0 hosts.
- The official installer reads top-level `engines.dsh`. Regression tests cover the range boundaries so a new RC number alone no longer blocks upgrades. The range stops before `0.3.1-0`. Future builds still require runtime testing.

## [0.10.0] - 2026-12-12

### 中文

**按项目安排记忆，也能单独暂停一次对话。** 本版解决 [#19](https://github.com/Qinling-Melon-Farmers/dsh-memoir/issues/19)，并适配 DSH `0.3.0-rc.1`。升级后沿用现有设置，原有记忆和快照无需迁移。

#### 从哪里开始

在目标会话中打开 **记忆 → 记忆设置**，核对项目路径和会话标识。修改后点击 **保存项目与会话设置**。全局默认值仍在下方单独保存。

- **长期编码项目**可以将自动蒸馏设为每 3 个有效工作回合、至少 2 次工具调用、冷却 10 分钟。三项同时满足才会提醒。只覆盖需要调整的字段，取消「项目自定义」并保存即可恢复继承。
- **文书工作**可以只关闭项目的自动蒸馏，继续使用已有记忆、按需检索和主动记录。
- **临时会话**可以单独停用记忆，不影响同一项目的其他对话。若停用整个项目，所有会话都受限，重新启用项目时仍保留单独停用的会话。

#### 停用与数据边界

停用后，Memoir 停止注入记忆和追加蒸馏提醒，并阻止 Agent 通过记忆工具读写。项目停用还会禁止面板写入和自动刷新项目 Markdown，并从其他项目的 Agent 全局检索结果中排除。管理面板仍可查看已有记录。已发送的上下文、排队中的消息和已完成的写入无法撤回。

项目和会话设置保存在独立文件，使用跨进程锁和版本检查。遇到多窗口编辑冲突时，请重新加载后再修改。

#### 升级前请确认

- 保留已支持的 0.2 版本。新增的 0.3 支持限于 `0.3.0-rc.1`，需 Node.js `^24.22.3 || >=26.13.1`。Web 和桌面端分别管理插件，请核对各自宿主版本。
- 升级前备份 DSH_HOME。新会话继续使用官方工具结果元数据，覆盖 JSONL、压缩 JSONL 和 SQLite 的冷重开回归。历史日志修复工具暂不支持此 RC，升级不会自动改写旧日志。

### English

**Choose how each project uses memory, or pause one conversation.** This release addresses [#19](https://github.com/Qinling-Melon-Farmers/dsh-memoir/issues/19) and adds DSH `0.3.0-rc.1`. Existing settings still apply. Records and snapshots need no migration.

#### Getting started

Open **Memory → Memory settings** in the target conversation. Check the path and session ID, then **Save project and session settings**. Global defaults are saved separately below.

- **Coding projects** can require 3 worked turns, at least 2 tool calls and a 10-minute cooldown. All three conditions must hold. Override only the fields you need. Clear an override and save to resume inheritance.
- **Writing projects** can turn off automatic distillation alone while retaining injection, recall and explicit saves.
- **Temporary conversations** can opt out independently. Disabling a project takes precedence over all its sessions. Re-enabling it preserves individual opt-outs.

#### What disabling does

Disabling stops future memory injection, agent tool reads and writes, and new reminders. Project opt-out also blocks panel writes and automatic Markdown refresh, and excludes the project from other agents’ global searches. Users can still inspect existing records. Already sent context, queued messages and completed writes cannot be recalled.

A separate settings file uses a cross-process lock and revision checks. Reload after a conflicting save before editing again.

#### Before upgrading

- Previously supported 0.2 hosts remain supported. The new 0.3 target is specifically `0.3.0-rc.1`, requiring Node.js `^24.22.3 || >=26.13.1`. Check Web and Desktop hosts separately.
- Back up DSH_HOME first. Tool results continue to use official metadata, with cold-reopen coverage for JSONL, compressed JSONL and SQLite. Historical repair does not support this RC. Upgrading does not rewrite old logs.

## [0.9.7] - 2026-12-05

### 中文

- 适配 DSH `0.2.3-alpha.3`，继续支持 `0.2.2-rc.5`。只对已验证的 alpha.3 增加明确版本声明；运行该宿主需满足其 Node `^24.22.3 || >=26.13.1` 要求。来源导航使用宿主会话导航，不再传入不合法的空字符串焦点；已打开会话的当前页签由宿主管理。
- 设置保存及复位在跨进程锁内重读，稀疏修改与磁盘最新值合并；读取时刷新其他宿主的修改并通知运行时订阅者。GUI 只提交改动字段，以内容 revision 检测旧窗口保存/复位并返回明确冲突，不覆盖已保存设置。当前 revision 作用于整份文件；不同字段发生并发编辑时也可能要求刷新重试。
- 损坏、未来格式和不可读设置文件禁止写入/复位，保留原件；启动和读取继续使用最近有效值或默认值。文件格式保持 v3；旧客户端未携带 revision 的请求仍可使用，不具有跨窗口编辑冲突保护。
- 增加真实多进程设置测试及 alpha SDK 门禁，覆盖工具执行、独立蒸馏回合、字面量注入和 JSONL / SQLite 冷重开。历史恢复 CLI **尚不支持 alpha.3**，仍会拒绝未经审阅后端；此限制独立于日常记忆能力。
- 工作区独立设置尚未加入，本轮先补全全局设置一致性的基础。

### English

- Support DSH `0.2.3-alpha.3` while retaining `0.2.2-rc.5`. Only the tested alpha.3 prerelease is explicitly admitted; that host requires Node `^24.22.3 || >=26.13.1`. Source links use host session navigation instead of an invalid empty focus; the host retains the selected tab of an already-open session.
- Settings saves/resets reread under a cross-process lock; sparse changes merge into the latest disk state. Reads refresh external changes and notify runtime subscribers. The GUI submits changed fields with a content revision and rejects stale saves/resets. Revisions cover the whole document, so concurrent edits to different fields may also require a refresh.
- Unreadable, malformed or future-format settings cannot be overwritten/reset. Startup and reads retain the last valid state or defaults. Format v3 is unchanged; legacy requests without a revision remain supported but do not detect stale editor conflicts.
- Add real multi-process settings tests and an alpha SDK gate for tools, independent distillation turns, literal prompts and JSONL / SQLite cold reopen. Historical repair **does not support alpha.3** and continues to reject unreviewed backends independently of everyday memory support.
- Workspace-specific settings are not included yet; this change establishes consistent global settings first.

## [0.9.6] - 2026-11-19

### 中文

- **DSH 0.2.2-rc.3 适配**：升级开发 SDK 与匹配的 Zod，固定间接开发 peer，避免混入其它宿主版本。CI 持续覆盖 0.2.1-rc.5、0.2.2-rc.1 / rc.2 / rc.3 / rc.5。
- **会话与恢复**：恢复 CLI 新增已审计的 rc.2 / rc.3 / rc.5 后端，使用选定安装的官方校验器，覆盖 catalog 名称及重复名称约束。#14 回归覆盖真实 Agent 后续回合、record/update 回执、两种存储编码及冷重开，保留无危险自定义事件的预防修复。恢复仍只处理原生 v4 单文件，须先只读检查、停机、备份；不自动迁移或修复真实日志。
- **召回限额**：memoir_read 的 limit 现在限制整次调用返回条数，覆盖 project / global / all、有无 query、compact / full。all 保留本项目优先并去重，再用剩余额度展示全局结果；这不是跨项目统一 BM25 排名。输出仍受字符预算限制。
- **写入可靠性**：新正文最多 262,144 个 UTF-16 代码单元；tags 与 supersedes 各最多 64 项、每项 128 个代码单元。Agent、HTTP 与直接 store 写入共用校验，旧超长记录仍能读取，不自动截断。四种 Agent 语言均提供对应错误。
- **治理事务**：在同一写锁内刷新、重新计算候选并写入，拒绝本次调用取得锁前后已变化的更新/替代目标；补充精确正文重复检测和并发回归。跨 HTTP 请求的候选确认版本 token 尚未实现，不能保证发现从上次展示到本次调用开始之间的所有修改；显式 force-record 语义不变。
- **原生 UI**：新增左侧「记忆」入口，跟随主会话的工作区，保留会话、设置与右侧面板；插件列表新增独立图标及中英元数据。插件信息区和原生插件设置页显示官方版本/兼容性检查结果，只提示稳定版，安装仍由宿主确认。检查只发送包名、不发送记忆内容或项目路径，十五分钟内复用结果。
- **测量修正**：benchmark 命中率读取真实缓存计数差值；recall probe 将纳秒正确转换为微秒。此修复不代表检索质量或模型缓存收益提高。
- 旧宿主没有公开版本查询接口时，更新提示降级为宿主插件页指引，不阻止记忆加载。
- 记忆库、设置与冻结快照格式不变。工作区独立设置、设置并发控制、跨请求确认令牌及完整质量数据集仍在后续规划。

### English

- **DSH 0.2.2-rc.3 compatibility**: update the development SDK and matching Zod, pin transitive development peers, and retain CI coverage for 0.2.1-rc.5 and 0.2.2-rc.1 / rc.2 / rc.3 / rc.5.
- **Sessions and recovery**: add audited rc.2 / rc.3 / rc.5 backends using validators from the selected official installation, including catalog-name and duplicate-name constraints. Extend #14 regressions through real Agent follow-up turns, record/update receipts, both storage encodings and cold reopen. Recovery remains an explicit native-v4 single-file operation requiring audit, shutdown and backup; no automatic session migration or repair.
- **Recall limits**: memoir_read now enforces limit across the entire call for project/global/all, with or without a query, in compact/full output. all retains project-first ordering and deduplication, then fills the remaining budget globally; it is not one cross-project BM25 ranking. Character limits still apply.
- **Write bounds**: new content is limited to 262,144 UTF-16 code units; tags and supersedes each allow 64 items of at most 128 code units. Agent, HTTP and store writes share validation. Legacy oversized data remains readable without automatic truncation. Errors follow all four supported Agent languages.
- **Governance transactions**: refresh, recompute candidates and write under one lock; reject update/supersede targets changed between the current call's pre-lock snapshot and locked confirmation. Add exact-content detection and concurrency regressions. No cross-request confirmation token is implemented yet, so changes between an earlier displayed candidate and the start of this call are not all detected. Explicit force-record is unchanged.
- **Native UI**: add left-side Memory navigation scoped to the main conversation, retain existing views, and supply a dedicated icon and bilingual plugin metadata. Show host-provided stable-version/compatibility status in plugin information and native settings. Only package identity is queried, never memories or workspace paths; results are reused for fifteen minutes. The host still confirms installation.
- **Measurement fixes**: compute benchmark cache-hit rate from real counter deltas and correctly convert recall-probe nanoseconds to microseconds. This does not claim improved relevance or model-cache savings.
- Hosts without the public version-query API fall back to a Plugins-page hint without blocking memory views.
- Memory, settings and frozen-snapshot formats stay unchanged. Workspace overrides, settings concurrency, cross-request confirmation tokens and the full quality dataset remain planned.

## [0.9.5] - 2026-11-06

### 中文

- **DSH `0.2.2-rc.1` 适配**：开发 SDK 升级至 rc.1 / Cordis 4.1。投影注册等待就绪后才挂载工具、HTTP 路由与自动蒸馏监听，状态读取使用新句柄；旧版 DSH 的 disposer / registry 读取由独立兼容分支处理。投影 v3、记忆与快照数据格式不变。
- 宿主与 npm peer 范围显式纳入 `>=0.2.2-rc.1 <0.2.2`，保留旧兼容线；开发所用的新 SDK 与该 DSH 版本要求 Node `>=24.9.0`；插件自身的 Node engine 保留 `^22.19.0 || >=24.0.0`，继续支持旧宿主运行。版本范围不代表所有未来构建均已验证。
- 更新真实 Agent 测试环境，按官方生命周期初始化 AgentRegistry，并在新 SDK 中注册独立的原生工具执行器；覆盖自动蒸馏、提示注入与会话持久化。CI 将 rc.1 与旧 rc.5 均列为必须通过的兼容检查。
- **恢复 CLI 新增官方 `0.2.2-rc.1` 白名单**：保留原有八个已审计后端；显式核对宿主/backend 版本及实际解析的 SDK 依赖树，拒绝混版与未知版本。仍只处理原生 v4，使用官方会话写锁，并遵守[恢复说明](./SESSION_RECOVERY.md)的格式与 generation 边界。升级不自动修改旧日志；须先只读检查，全部宿主退出并独立备份后，再显式 `--apply --host-stopped`。

- **README 结构重整**：中英文同步归位安装、使用、配置与历史兼容说明，保留截图来源及恢复边界；明确 `limit` 按分支/项目应用，并非统一的整次调用总数上限，`all` 不保证整次全局 Top-K；跨进程锁保障限定为记忆库写入，设置仍缺少跨进程刷新与冲突检测。仅澄清现有行为，不表示这些技术债已修复。

### English

- **DSH `0.2.2-rc.1` compatibility**: move the development SDK to rc.1 / Cordis 4.1. Await projection readiness before exposing tools, HTTP routes or distillation listeners, then read through the ready handle. A separate compatibility path retains the legacy disposer / registry API. Projection v3, memory and snapshot formats remain unchanged.
- Explicitly admit `>=0.2.2-rc.1 <0.2.2` in host and npm peer ranges while retaining the previous compatibility lines. Development with the new SDK and this DSH version require Node `>=24.9.0`. The plugin's own Node engine remains `^22.19.0 || >=24.0.0` for runtime support on older hosts; the range is not verification of every future build.
- Update real Agent fixtures to initialize AgentRegistry through its public lifecycle and register the separate native tool executor on the new SDK, covering distillation, prompt injection and session persistence. Make both rc.1 and the previous rc.5 required CI compatibility checks.
- **Recovery CLI adds official `0.2.2-rc.1` to its allowlist:** retain the eight previously reviewed backends. Check matching host/backend versions and the actually resolved SDK dependency tree; reject mixed or unknown versions. Native v4 only, the official session lease, and the format and generation limits in [session recovery](./SESSION_RECOVERY.md#english) remain required. Upgrading never rewrites existing logs automatically: audit first, stop every host and back up independently, then apply with `--apply --host-stopped`.

- **README reorganization:** align installation, usage, configuration and historical compatibility sections in both languages, retaining screenshot sources and recovery boundaries. Clarify that `limit` applies by branch/project rather than as a uniform total-call count cap, and `all` does not guarantee a single global Top-K. Scope cross-process locking guarantees to memory-store writes; settings still lack cross-process refresh and conflict detection. These are documentation clarifications, not fixes for the underlying technical debt.

## [0.9.4] - 2026-11-01

### 中文

- **DSH `0.2.1-rc.5` 基线**：开发与验证 SDK 统一固定到 rc.5，全量回归在 rc.5 基线通过。`session-persistence-jsonl` 的库代码在 rc.2 → rc.3 → rc.4 → rc.5 之间逐字节一致（2026-11-01 审计），运行时兼容与此一致。宿主/peer 范围保持 `>=0.2.0-rc.1 <0.3.0-0 || >=0.2.1-alpha.1 <0.2.1` 不变；0.2.2 稳定版发布时将自动被第一条款覆盖。
- **恢复 CLI 扩展至 rc.3 / rc.4 / rc.5**：基于零差异审计，`dsh-memoir-repair` 的已审计后端白名单从五个官方 SDK 版本扩展到八个；格式、Zstandard、租约与 generation 安全边界不变，仍只处理显式指定文件，执行恢复仍须停止全部宿主并独立备份后 `--apply --host-stopped`。[恢复说明](./SESSION_RECOVERY.md)同步更新。
- **兼容基线一致性回归**：新增 `test/compat-baseline.test.ts`，防住三类已实际发生的脱节——JSONL devDependency 必须在恢复白名单内、`dsh.engines` 与 peer 范围必须放行编译基线（含自实现的零依赖 semver 预发布匹配器及 npm 预发布判定自检）、双语恢复文档必须列全白名单版本。`session-repair` 帮助文本测试改为从脚本动态解析白名单，不再硬编码版本列表。
- **CI SDK 兼容矩阵**：新增 `compat` job——基线 rc.5 作为硬门禁，`0.2.2-alpha.2` 作为 advisory 预警；新增 `scripts/compat-swap.mjs` 供本地与 CI 切换 SDK 基线（探测运行通过 `DSH_COMPAT_SWAP` 跳过基线锁定测试）。
- **0.2.2 预发布预检（未放行）**：`0.2.2-alpha.2` 将 Node 最低要求抬到 `>=24.9.0`（移除 Node 22）、cordis 升至 4.0.6-alpha.1，并包含公开契约变化：`PromptAssembly` 拆分出 `PromptPresentation` 且 `system-prompt/assemble` 回调签名变化、Session 创建公告协议加严、`AgentLoop` 构造签名重构并删除 `turnBoundaryProjectionDefinition`、`ProjectionDefinition` 需要两个类型参数（memoir 现用单参形式失效）、`session-persistence-jsonl` 弃用 Node 22 解码器。memoir 的 10 个直接导入符号中 9 个不受影响；未通过门禁前不扩大 engine 范围，待 0.2.2 beta/rc 再适配。
- store v4 / settings v3 / snapshot v1 保持不变，无需迁移或清空记忆。双语 README、应用内更新公告与兼容矩阵同步；应用内 SDK 基线显示随构建自动更新。

### English

- **DSH `0.2.1-rc.5` baseline:** development and verification SDKs are uniformly pinned to rc.5, and the full regression suite passes on it. The `session-persistence-jsonl` lib is byte-for-byte identical across rc.2 → rc.3 → rc.4 → rc.5 (audited 2026-11-01); runtime compatibility follows. Host/peer ranges stay `>=0.2.0-rc.1 <0.3.0-0 || >=0.2.1-alpha.1 <0.2.1`; a stable 0.2.2 will be covered by the first clause automatically.
- **Recovery CLI extended to rc.3 / rc.4 / rc.5:** based on the byte-for-byte audit, the `dsh-memoir-repair` reviewed-backend allowlist grows from five to eight official SDK versions. Format, Zstandard, lease and generation safety boundaries are unchanged; the utility still processes one explicitly named file, and applying recovery still requires stopping every host, backing up independently, then `--apply --host-stopped`. [SESSION_RECOVERY.md](./SESSION_RECOVERY.md#english) is updated accordingly.
- **Compatibility-baseline regressions:** new `test/compat-baseline.test.ts` prevents three drift classes that actually occurred — the JSONL devDependency must stay inside the recovery allowlist, `dsh.engines` and peer ranges must admit the compile baseline (with a self-contained zero-dependency semver prerelease matcher and self-checks of npm's prerelease decisions), and both recovery documents must list every allowlisted version. The `session-repair` help test now parses the allowlist from the script instead of hardcoding versions.
- **CI SDK compat matrix:** a new `compat` job runs the pinned rc.5 baseline as a hard gate and `0.2.2-alpha.2` as an advisory signal; `scripts/compat-swap.mjs` switches SDK baselines locally and in CI (probe runs export `DSH_COMPAT_SWAP` so the baseline-pinning tests skip themselves).
- **0.2.2 prerelease reconnaissance (not admitted):** `0.2.2-alpha.2` raises the Node floor to `>=24.9.0` (dropping Node 22) and moves cordis to 4.0.6-alpha.1, with public-contract changes: `PromptAssembly` splits out `PromptPresentation` and the `system-prompt/assemble` callback signature changes, the Session creation-announcement protocol tightens, the `AgentLoop` constructor is restructured and `turnBoundaryProjectionDefinition` is removed, `ProjectionDefinition` now requires two type arguments (Memoir's single-argument form stops compiling), and `session-persistence-jsonl` drops its Node 22 decoder. Nine of Memoir's ten direct imports are unaffected. Engine ranges stay unchanged until the gates pass; adaptation follows at 0.2.2 beta/rc.
- Store v4 / settings v3 / snapshot v1 remain unchanged; no memory migration or reset is required. Both READMEs, the in-app release notice and the compatibility table are synchronized; the in-app SDK baseline readout follows the build automatically.

## [0.9.3] - 2026-10-19

### 中文

- **存储失败时拒绝继续（[#16](https://github.com/Qinling-Melon-Farmers/dsh-memoir/issues/16)）**：先检查 store 版本，再解释其结构；未来格式拒绝加载或覆盖，不能误当损坏文件重置。读取错误、损坏文件备份失败均向上传递，失效内存缓存，避免后续调用沿用旧状态覆盖原件。只有原始文件成功保留为唯一 `.corrupt.*` 备份后才允许建立空库。
- **Windows rename 有界重试（#16）**：原子写入和损坏文件备份遇到临时 `EPERM` / `EBUSY` 时进行有限次数重试；其它错误或重试耗尽仍报错，不删除目标文件来强行替换。
- **准确报告已提交写入（#16）**：以原子 rename 成功为提交点；随后用于刷新缓存的 `stat` 失败时，使缓存失效并在下次读取重试，不把已落盘的写入误报为未保存。
- **Hot Memory 硬预算（#16）**：超出剩余硬预算的候选跳过后继续扫描，避免一条过大的记忆阻断后续较小条目。首条过大时按完整渲染块截短正文，必要时连标题一起缩短；最小块也无法容纳则跳过。长标题、标题与分组开销都纳入硬上限，保持既有分组优先级和 soft target 语义，不修改原始条目。
- **关闭记忆 section 的变量插值（[#17](https://github.com/Qinling-Melon-Farmers/dsh-memoir/issues/17)）**：使用官方 `PromptSection` 的 `interpolate: false` 按字面量输出该 section，防止未知、畸形及已注册变量形式的 `{{...}}` 记忆文本触发模板求值或阻断组装。新选择的记忆、进程内旧快照和磁盘恢复的旧快照均按原文进入 prompt，保留花括号与冻结前缀；原始记忆 JSON、`PROJECT_MEMORY.md` 和已存磁盘快照保持原样。**升级并重新加载插件即可，无需删除旧快照。** 感谢 [mikemikimike](https://github.com/mikemikimike) 在 [PR #18](https://github.com/Qinling-Melon-Farmers/dsh-memoir/pull/18) 中的报告、输出边界分析及旧快照方案对问题定位的帮助。
- **DSH `0.2.1-rc.2` 适配**：官方 npm SDK 统一固定到 rc.2，保留 `0.2.0-rc.1 / rc.2` 与 `0.2.1-alpha.1 / alpha.2` 兼容线；host/peer 范围仍为 `>=0.2.0-rc.1 <0.3.0-0 || >=0.2.1-alpha.1 <0.2.1`。适配 JSONL 后端的具名 `apply` 导出和 generation（日志代际）恢复协议。
- **恢复 CLI 扩展至 alpha.2 / rc.2**：审计活动 generation 选择、格式目录、写锁与句柄生命周期，并覆盖真实 JSONL / Zstandard 写入、冷读取和锁竞争。仅支持 [恢复说明](./SESSION_RECOVERY.md) 列出的五个官方 SDK 版本；混合 SDK、被新格式取代的 v4、非规范目录、路径别名及混合编码拒绝操作。工具默认只读检查一个显式指定文件；#14 的旧回执恢复仍须停止相关宿主、独立备份后显式执行。#17 修复不重写历史日志，也不提供任意旧日志修复或格式迁移。
- 纳入此前未发布的 alpha.2 适配：保留 `tool/result.meta` 回执与独立蒸馏回合，不切换到 `appendPluginRecord`。项目记忆继续绑定会话原始项目，可变执行目录不改变归属或已冻结基线；恢复时保留目录切换事件及可忽略插件记录，CLI 帮助与错误版本列表复用同一支持名单。
- 新增 44 项存储安全回归及真实 prompt / 持久化测试；修复诊断将未实际渲染的第 4 条工作记忆计入已选数量的问题。rc.2、alpha.2、alpha.1 与 0.2.0-rc.2 通过类型检查和全套回归；0.2.0-rc.1 另通过 prompt、持久化及恢复专项回归。CI 增加 Windows / Linux 双平台矩阵；这些测试不代表任意未来 SDK 或任意损坏日志均受支持。
- 同步双语 README、安装版本、兼容矩阵、SDK 基线与应用内更新摘要，明确区分 #17 升级重载生效和 #14 旧日志显式恢复。store v4 / settings v3 / snapshot v1 保持不变，无需迁移或清空记忆。

### English

- **Fail closed on store errors ([#16](https://github.com/Qinling-Melon-Farmers/dsh-memoir/issues/16)):** check the store version before interpreting its shape. Refuse to load or overwrite future formats instead of treating them as corrupt and resetting them. Propagate read errors and failed corrupt-file backups, invalidating cached state so later calls cannot overwrite the original using a stale view. Allow a fresh store only after preserving the original as a unique `.corrupt.*` backup.
- **Bound Windows rename retries (#16):** retry temporary `EPERM` / `EBUSY` failures during atomic writes and corrupt-file backups a limited number of times. Other errors and exhausted retries still fail; never delete the destination to force replacement.
- **Report committed writes accurately (#16):** a successful atomic rename is the commit point. If the subsequent `stat` used to refresh the cache fails, invalidate the cache and retry on the next read without reporting the persisted write as unsaved.
- **Enforce the Hot Memory ceiling (#16):** skip candidates that exceed the remaining hard budget and keep scanning so an oversized entry cannot block smaller ones. Shorten an oversized first entry's content and, if necessary, its title against the complete rendered block; skip it if even the minimum block cannot fit. Include long titles and heading/group overhead in the ceiling, retaining group priorities and soft-target behavior without mutating original entries.
- **Disable variable interpolation for the memory section ([#17](https://github.com/Qinling-Melon-Farmers/dsh-memoir/issues/17)):** use the official `PromptSection` option `interpolate: false` to emit this section literally, preventing unknown, malformed and registered-variable forms of `{{...}}` in memory from triggering template evaluation or breaking assembly. Newly selected memory, cached old snapshots and restored disk snapshots enter the prompt verbatim, preserving braces and the frozen prefix; original memory JSON, `PROJECT_MEMORY.md` and stored disk snapshots stay unchanged. **Upgrade and reload the plugin; old snapshots need no deletion.** Thanks to [mikemikimike](https://github.com/mikemikimike) for the report, output-boundary analysis and old-snapshot approach in [PR #18](https://github.com/Qinling-Melon-Farmers/dsh-memoir/pull/18), which helped locate the problem.
- **DSH `0.2.1-rc.2` compatibility:** pin official npm SDKs to rc.2, retaining the `0.2.0-rc.1 / rc.2` and `0.2.1-alpha.1 / alpha.2` compatibility lines. Keep the host/peer range `>=0.2.0-rc.1 <0.3.0-0 || >=0.2.1-alpha.1 <0.2.1`. Adapt to the JSONL backend's named `apply` export and log-generation recovery protocol.
- **Extend recovery to alpha.2 / rc.2:** audit active-generation selection, the format catalog, leases and handle lifetime, with real JSONL / Zstandard writes, cold reads and lease-contention coverage. Support only the five official SDK versions listed in [SESSION_RECOVERY.md](./SESSION_RECOVERY.md#english); reject mixed SDKs, superseded v4 generations, noncanonical directories, path aliases and mixed encodings. The utility defaults to auditing one explicitly named file. Repairing #14's legacy receipts still requires stopping related hosts, making an independent backup and explicitly applying recovery. #17's fix neither rewrites historical logs nor provides arbitrary old-log repair or format migration.
- Include the previously unreleased alpha.2 adaptation: retain `tool/result.meta` receipts and separate distillation turns without switching to `appendPluginRecord`. Memory stays anchored to the session's original project; mutable execution directories do not redirect ownership or replace the frozen baseline. Preserve working-directory transitions and ignorable plugin records during recovery, and generate CLI help/error version lists from the same allowlist.
- Add 44 store-safety regressions and real prompt/persistence tests; fix diagnostics counting a fourth work entry that was never rendered as selected. Typechecks and full regressions pass on rc.2, alpha.2, alpha.1 and 0.2.0-rc.2; separate prompt, persistence and recovery regressions pass on 0.2.0-rc.1. Add Windows / Linux CI coverage. These tests do not establish support for arbitrary future SDKs or damaged logs.
- Update both READMEs, installation versions, compatibility tables, SDK baseline and in-app highlights, distinguishing #17's upgrade-and-reload protection from explicit recovery of #14's old logs. Store v4 / settings v3 / snapshot v1 remain unchanged; no memory migration or reset is required.

## [0.9.2] - 2026-10-09

### 中文

- 预适配官方 npm DSH `0.2.1-alpha.1`，保持 rc.1 SDK 构建基线与 `0.2.0-rc.1 / rc.2` 支持。manifest 和 peer 范围显式包含 `>=0.2.1-alpha.1 <0.2.1`，避免标准 semver 将不同补丁号的预发布版本排除；不宣称未来 alpha 已验证。
- 修复 #15：跨项目查询不再将项目部分已经展示的匹配项误报为截断；仅将实际输出成功的项计入展示/去重，待全局部分完成后再判断剩余结果。保留真实 limit 与输出预算提示，覆盖中英德俄工具文案。
- Issue 自动化识别中英文栏目及四种英文分类值，避免完整英文报告被误报为缺少信息；保留真实缺项检查与只提示、不自动关闭的约束。
- 历史恢复工具预适配已审计的 `0.2.1-alpha.1` v4 格式和锁协议；仍只接受明确审计过的后端版本、只处理指定文件，升级不会自动改写旧日志。

### English

- Prepare support for official npm DSH `0.2.1-alpha.1`, retaining the rc.1 SDK build baseline and `0.2.0-rc.1 / rc.2` support. Manifest and peer ranges explicitly include `>=0.2.1-alpha.1 <0.2.1` so standard semver does not exclude prereleases on a different patch tuple; future alpha builds are not claimed as verified.
- Fix #15: cross-project recall no longer counts already displayed project matches as truncated. Count/deduplicate only successfully rendered entries and defer pending-result accounting until the global pass. Preserve genuine limit/output-budget notices, with Chinese, English, German and Russian regression coverage.
- Recognize Chinese/English issue headings and four English classification values, without false missing-information warnings for complete English reports. Retain genuine missing-field checks and advisory-only behavior; never auto-close issues.
- Prepare the recovery utility for the reviewed `0.2.1-alpha.1` v4 format and lease protocol. It still accepts only explicitly reviewed backends and a named file; upgrading never rewrites historical logs automatically.

## [0.9.1] - 2026-09-30

### 中文

- **影响与升级边界（#14）**：0.8.1–0.9.0 在实际写入记忆后会追加缺少 `ignorable` 的自定义回执，导致 DSH 重新读取时拒绝整份会话；原始日志与记忆 JSON 并未因此被删除。**0.9.1 阻止新增异常回执，但安装/升级不会自动修复旧日志；仅升级 DSH 也不能修复此问题。**
- 补验官方 DSH `0.2.0-rc.2`；保留 rc.1 兼容下限，恢复工具明确支持已审计的 rc.1 / rc.2 校验器与锁协议。
- 修复 #14：停止追加不受宿主持久化读取端支持的 `dsh-memoir/written` 事件，成功直接写入改用官方 `tool/result.meta` 保存提交标记；投影升级至 v3 并重放旧 checkpoint。保留活跃会话内嵌套工具/JSON 已提交但 Markdown 失败的真实保存判定，不把待确认或工具调用本身算作保存；冷重启后无持久元数据的这些特殊路径保持未知。
- **npm 包内置历史恢复能力**：随包提供 `dsh-memoir-repair` 命令、`scripts/repair-session-receipts.mjs` 和双语 `SESSION_RECOVERY.md`，无需 Git 源码。默认只读审计单个明确文件，不扫描用户目录；**执行恢复须先退出所有相关 Web/CLI/桌面宿主并独立备份，再传 `--apply --host-stopped`**，脚本还会取得官方写锁。建议用 Node 24 并显式指定官方 DSH 安装目录。
- 恢复只给符合旧版结构的回执补外层 `ignorable: true`，不删事件、不重排 seq、不改正文/时间/工具数据；原始字节先保存在同目录唯一 `.bak`，验证后原子替换。支持原生 v4 JSONL 与带校验和的多帧 Zstandard，存储/解压后各限 128 MiB；日志损坏/截断、其它未知必需事件、链接、并发修改及未审计格式拒绝处理。重复执行是无操作；备份和失败暂存文件不会自动删除。
- 权限边界：POSIX 要求原文件 uid/gid 匹配当前有效身份；Windows 新文件继承目录 ACL，不保留原文件专属 ACL，只可在继承权限已能保护全部日志的目录执行，且会话锁限同一登录会话。本工具不是通用数据恢复或自动迁移器；恢复前先停止旧插件写入，恢复后使用 0.9.1，避免再次产生异常回执。
- 更新中英双语应用内公告，明确提示“新写入已修复、旧日志需单独恢复”；已确认过 0.9.0 公告的用户仍能看到本补丁提示。记忆 store v4 / settings v3 / snapshot v1、现有 UI 布局与自动注入语义不变。
- 修复 Issue 机器人拒绝纯文本日志及覆盖维护者重开的问题（#14）：模板检查与标题查重仅提供建议，不再自动关闭或自动判定重复；同一建议原位更新，测试、代码引用与补丁改为可选。

### English

- **Affected versions and upgrade boundary (#14):** 0.8.1–0.9.0 appends a custom receipt without `ignorable` after committing memory. DSH then refuses the entire persisted session on reopen; this does not delete the raw log or memory JSON. **0.9.1 prevents new invalid receipts, but installing/upgrading does not repair old logs. Upgrading DSH alone is insufficient.**
- Verify against official DSH `0.2.0-rc.2` while retaining the rc.1 compatibility floor; explicitly support the reviewed rc.1 / rc.2 validators and lease protocols in the recovery tool.
- Fix #14: stop appending `dsh-memoir/written`, which the host's persisted-session reader rejects. Successful direct writes carry a commit receipt in official `tool/result.meta`; projection v3 replays old checkpoints. Preserve live commit tracking for nested tools and JSON commits followed by Markdown failure; neither an unresolved candidate nor a call alone counts as saved. Those special outcomes remain unknown after a cold restart if no durable metadata exists.
- **Recovery is included in the npm package:** the `dsh-memoir-repair` command, `scripts/repair-session-receipts.mjs` and bilingual `SESSION_RECOVERY.md` require no Git checkout. Default operation audits one explicitly named file without scanning user directories. **Exit every related Web/CLI/desktop host and independently back up first; applying then requires `--apply --host-stopped`** and the official write lease. Use Node 24 and explicitly supply the official DSH installation directory.
- Repair only adds envelope-level `ignorable: true` to exact legacy receipts, preserving event order, seq, content, timestamps and tool data. Verify an exact adjacent `.bak` before atomic replacement. Support native v4 JSONL and checksummed multi-frame Zstandard, capped at 128 MiB stored/expanded; refuse torn/corrupt logs, other unknown required events, links, concurrent changes and unreviewed formats. Repeated repair is a no-op; backups and failed staging files are retained.
- Permission boundaries: POSIX requires matching effective uid/gid; Windows replacements inherit directory ACLs and do not retain custom source-file ACLs. Apply only where inherited permissions already protect all log data; the Windows lease is scoped to one login session. This is not a general recovery/migration tool. Stop old plugin writes before recovery and use 0.9.1 afterwards to avoid recurrence.
- Refresh Chinese/English in-app highlights to distinguish prevention from old-log recovery, including users who acknowledged 0.9.0. Memory store v4 / settings v3 / snapshot v1, existing UI layout and injection semantics remain unchanged.
- Fix issue automation rejecting plain-text logs and overriding maintainer reopen decisions (#14). Template checks and title similarity are advisory only: no automatic closure or duplicate verdict; update one advisory in place, and make tests, code references and patches optional.

## [0.9.0] - 2026-09-28

### 中文

- 新增离线版本公告：记忆会话页首次打开显示内联摘要，明确确认后同版本不再自动显示，关于区可手动重看。中英切换、多实例通知与禁用存储降级；不联网、不修改记忆、设置页/侧栏不自动展示。

- 新增德语 `de`、俄语 `ru` Agent 文案（#8），覆盖工具/参数说明、注入与蒸馏提示、结果、投影标题及校验/治理错误；GUI 可选四种 Agent 语言，界面本身仍为中英双语。保留默认中文、固定工具标识和用户记忆原文，不推断语言或自动翻译。
- 按完整语言标识隔离持久冻结快照，防止德语/俄语误用中文快照空间。BM25 分词保留 Unicode 字母、组合标记和数字并做 NFC 归一化，修复俄文字母被丢弃、德语变音字符被拆开的召回缺口；保留词频、缓存与现有中文/代码查询回归，不提供跨语言语义搜索。
- 更新双语 README 的新版 UI 预览；设置保存操作回归正常文档流，避免遮住字段，保留表单到底可达性。新版组件预览与历史版本截图明确区分。
- 将插件名、版本、GitHub、文档和记忆设置快捷入口移至记忆面板顶部，在会话、设置和右侧栏首屏可见，长列表滚动时不随内容消失。兼容详情与反馈仍可折叠，展开区有独立高度限制；不自动联网、跳转或收藏。
- 通过公开 `plugins.bundle.config` 为原生插件详情页提供设置入口，复用现有表单和存储；管理器缺失或重载不阻塞其它入口，不冒充官方插件。新增布局、双语、保存与生命周期回归。
- 正式适配官方 npm DSH `0.2.0-rc.1`，开发 SDK 与 peer/engine 边界为 `>=0.2.0-rc.1 <0.3.0-0`；不再安装到旧 0.1.7，旧宿主固定 Memoir 0.8.2。store v4 / settings v3 / snapshot v1 不变。
- 将 Issue 自动补标推广至 `bug` / `enhancement` / `documentation` / `question`；外部贡献者无需标签权限，标签 API 失败只告警，正文/证据仍独立校验。保留已有标签，未知分类交由维护者判断；增加重复检测及 PR 审核不依赖缺标的回归覆盖。本项仅调整仓库自动化，不改 npm 插件运行时。

### English

- Add offline release highlights on first opening of the Memory Conversation view. Explicit acknowledgment suppresses repeat display for that version; About allows manual replay. Bilingual copy, instance coordination and blocked-storage fallback; no network or memory writes, and no automatic notice in Settings/sidebar.

- Add German (`de`) and Russian (`ru`) agent-facing copy (#8) for tools/parameters, injection and distillation prompts, results, projection headings, and validation/governance errors. The GUI offers four agent languages but remains Chinese/English itself. Preserve the Chinese default, stable tool identifiers and user content; no language inference or automatic translation.
- Namespace persistent frozen snapshots by the complete language identifier, preventing German/Russian from sharing the Chinese namespace. BM25 tokenization now preserves Unicode letters, combining marks and numbers with NFC normalization, fixing discarded Cyrillic and split German umlauts. Preserve term frequency, caching and existing Chinese/code-query regressions; no cross-language semantic search.
- Refresh bilingual README previews with explicit component-preview/historical version labels. Keep settings actions in normal document flow so they cannot cover fields while remaining reachable at the end of the form.
- Move plugin identity, version, GitHub, documentation and the memory-settings shortcut to the top of Conversation, Settings and sidebar panels, visible before scrolling and independent of long memory lists. Compatibility details and feedback remain collapsible with bounded height; no automatic network requests, navigation or starring.
- Contribute configuration to the native plugin detail page through public `plugins.bundle.config`, reusing the existing form and store. Missing/reloaded managers do not block other entries; Memoir does not register as an official plugin. Add layout, bilingual, save and lifecycle regressions.
- Support official npm DSH `0.2.0-rc.1`, with matching development SDKs and peer/engine range `>=0.2.0-rc.1 <0.3.0-0`. Keep Memoir 0.8.2 on legacy DSH 0.1.7. Store v4 / settings v3 / snapshot v1 remain unchanged.
- Extend automatic issue classification to `bug`, `enhancement`, `documentation` and `question`. External contributors need no labeling permissions; label API failures only warn while body/evidence validation remains independent. Preserve existing labels and leave unknown types to maintainers; add regressions keeping duplicate detection and PR review independent of missing labels. Repository automation only; no npm runtime change.

## [0.8.2] - 2026-09-27

### 中文

- 修复自动蒸馏遮住原任务答复（#13）：使用公开 `followup` 排入独立收尾回合，保留原任务回合最后一步。短回执、空输出和失败的收尾不再抢占原答案；不修改 DSH 核心、不重写旧会话。
- 通过可重放的来源标记排除收尾回合，避免递归蒸馏或虚增工作回合频率。记忆溯源保留原工作回合，保存回执归属实际执行回合；取消、冷却、去重和冻结 Hot Memory 语义保持。
- 新增可选原生右侧“记忆”面板及引导图标；保留会话/设置入口，复用同一数据层，按所属会话隔离项目、功能区及滚动。侧栏服务缺失/重载不阻塞原入口，注册与卸载仅处理本插件命名空间。
- 设置功能区新增默认折叠的双语“关于与帮助”，展示构建版本、宿主范围、SDK 基线、维护者及仓库/文档/Release/反馈链接。无后台更新检查、工作区远端探测或隐式数据上传；升级前提示核对宿主和预发布通道。
- 修复模板机器人因缺少 `bug` 标签误关外部报告（#12）：自动补标，仍校验正文/证据；可补全原 Issue 后请求重开，无需重复提单。
- 补充真实 npm AgentLoop 的确定性回合边界测试、来源/保存回执分离、重放/重挂载、防递归、React DOM 多实例隔离与安全双语外链回归。SDK 固定 `0.1.7-rc.2`，宿主范围仍为 `>=0.1.7-rc.1 <0.1.8-0`；store v4 / settings v3 / snapshot v1 和零普通运行时依赖不变。
- 旧版本已经生成的同回合折叠历史仍需展开过程或切换 Normal 查看；独立收尾仍消耗模型调用且可显示为单独回合，不宣称完全静默或修复宿主所有生产者的答案选择。

### English

- Fix auto-distillation obscuring the original task answer (#13): use public `followup` to queue a separate wrap-up turn and preserve the original turn’s final step. Short receipts, empty output and failed wrap-up work no longer displace it. No DSH core patch or history rewrite.
- Replayable source markers exclude wrap-up turns from recursive distillation and worked-turn cadence. Entry provenance retains the original work turn; save receipts belong to the executing turn. Cancellation, cooldown, deduplication and frozen Hot Memory semantics are preserved.
- Add an optional native right-sidebar Memory panel and guide icon while keeping Conversation/Settings entries. Reuse the same data layer with session-bound projects and independent surfaces/scroll state. Missing/reloaded sidebar services do not block existing entries; cleanup touches only Memoir’s namespace.
- Add collapsed bilingual About & help under Memory settings: build version, host range, SDK baseline, maintainer and repository/docs/releases/issues links. No background update checks, workspace-remote inspection or implicit uploads; upgrade guidance asks users to check host and prerelease compatibility.
- Fix the template bot closing external reports solely for a missing `bug` label (#12). Add the label automatically while retaining body/evidence checks; reporters can complete the original issue and request reopening without filing duplicates.
- Add deterministic real npm AgentLoop boundary tests, provenance/receipt separation, replay/remount and recursion guards, plus React DOM multi-instance and safe bilingual-link regressions. SDKs remain pinned to `0.1.7-rc.2`; host range `>=0.1.7-rc.1 <0.1.8-0`, store v4 / settings v3 / snapshot v1 and zero ordinary runtime dependencies are unchanged.
- Previously recorded same-turn folding still needs process expansion or Normal mode. Separate wrap-up remains model work and may appear as another turn; this is not fully silent distillation or a host-wide answer-selection fix for all producers.

## [0.8.1] - 2026-09-26

### 中文

- 调整桌面/Web 无皮肤设置页：继承宿主背景，补齐留白、卡片层级与正文行距；路径不再继承粗体，标签使用中性色，设置网格按可用宽度布局。保留皮肤变量与独立滚动。
- 自动蒸馏依据实际保存而非工具调用判断；新增保存、提醒后保存、失败/取消、相似记忆待确认和回执降级诊断。计数不代表语义正确率。
- 使用公开 Session projection 维护有界当前回合活动和可信来源，移除弃用的同步全历史读取。支持延迟挂载、checkpoint 恢复与重挂载；回执不含记忆正文，旧调用没有回执时不推断已写入。
- 开发 SDK 更新为 DSH `0.1.7-rc.2`，支持下限保留 rc.1。store v4 / settings v3 / snapshot v1 与零普通运行时依赖不变；声明宿主已有的 Zod 4 peer 用于投影验证。
- 补充保存回执、取消与部分写入失败、会话投影恢复、纠错、否定和跨项目隔离的自动化回归测试。

### English

- Refine unskinned Desktop/Web settings: inherit the host background, restore padding, layered cards and readable line height; use regular-weight paths, neutral tags and width-responsive settings fields. Preserve skin tokens and independent scrolling.
- Base distillation suppression on persisted writes, not invoked tools. Expose saved, saved-after-reminder, failed/canceled, unresolved-similarity and unavailable-receipt counters; these are not semantic-accuracy metrics.
- Replace deprecated synchronous full-history reads with a bounded public Session projection for turn activity and trusted provenance. Support late mounting, checkpoint recovery and remounting. Receipts contain no memory content; legacy calls without receipts are not assumed persisted.
- Pin SDKs to DSH `0.1.7-rc.2`, retaining the rc.1 floor. Preserve store v4 / settings v3 / snapshot v1 and zero regular runtime dependencies; declare the host's Zod 4 peer for projection validation.
- Add automated regressions for save receipts, cancellation and partial write failures, session projection recovery, corrections, negation and project isolation.

## [0.8.0] - 2026-09-23

### 中文

- 适配 DSH `0.1.7-rc.1`，SDK 与宿主/peer 约束更新为 `>=0.1.7-rc.1 <0.1.8-0`；旧 DSH 0.1.5 继续使用 0.7.1。
- 来源会话导航改用公开 `uiWorkspace.openSession`；设置页按主视图保留状态确定项目，不误用侧栏会话。移除多会话下可能滚错位置的全局 DOM 回合定位，保留来源会话打开与回合编号复制。
- 自动蒸馏使用 Session V4 专属消息来源 `dsh-memoir`；补充官方 V4 Session 与多会话项目选择回归。store v4、settings v3、持久快照与零普通运行时依赖保持不变。
- Windows 206/207 通过（1 项 POSIX 跳过），WSL 207/207 通过；双端 typecheck/build、三轮 Cordis/client 资源清理及 Windows 隔离宿主 HTTP/客户端资源通过。未完成真实浏览器交互或付费模型端到端验收；`snapshotEvents()` 弃用依赖仍在，后续迁移。

### English

- Target DSH `0.1.7-rc.1`, updating SDKs and host/peer requirements to `>=0.1.7-rc.1 <0.1.8-0`. Keep 0.7.1 on DSH 0.1.5.
- Navigate through public `uiWorkspace.openSession`; derive the settings project from main-view retention rather than a sidebar session. Remove global DOM turn scrolling that could target another conversation; retain source-session navigation and copyable turn IDs.
- Use the producer-owned `dsh-memoir` message source for Session V4 distillation; cover real V4 Sessions and multi-session project selection. Preserve store v4, settings v3, durable snapshots, and zero regular runtime dependencies.
- Windows passes 206/207 (one POSIX skip), WSL 207/207. Both pass typecheck/build; three Cordis/client cleanup cycles and isolated Windows host HTTP/client resources pass. Real-browser interaction and paid-model end-to-end validation remain unverified. Deprecated `snapshotEvents()` remains pending migration.

## [0.7.1] - 2026-09-13

### 中文

- 修复 #10：宿主默认按会话持久化完整 Memoir 注入段及 hash；重启恢复、LRU 淘汰和缩容后复用原始文本，新会话仍读取最新记忆。
- 采用每条记录独立文件、同 key 锁内二次检查及原子写入，避免多进程整表覆盖；按记忆数据源、设置文件和语言隔离。磁盘快照无 TTL，内存清理不删除磁盘记录。切回原语言会恢复该语言的原始基线。
- 校验版本、身份、数值、文本 hash 和大小；损坏/未知版本文件保持原样。存储不可用时保留当前进程快照，并通过双语诊断和限次日志明确降级。
- 兼容边界：旧会话没有持久快照时首次建立新基线，不能还原升级前已丢失的文本；存储失败、显式语言变化或手动删文件仍可能改变前缀。文本稳定不保证服务端缓存保留。
- 保持 DSH `>=0.1.5-rc.1 <0.1.6-0`、store v4 / settings v3、工具语义与零普通运行时依赖；补充真实跨进程、并发、淘汰、空基线、fork、损坏、权限和大小边界回归。
- 发布前确认最新 rc 为 `0.1.5-rc.2`（npm next；latest 仍为 rc.1），开发依赖更新到 rc.2，rc.1/rc.2 均完成 Windows/Linux 编译与全量回归。

### English

- Fix #10: the host persists each session's complete Memoir prompt section and hash. Resume after restart, RAM eviction, and shrinking reuse the original text; new sessions still see current memory.
- Use separate immutable records, per-key locking with a second read, and atomic writes instead of rewriting a private Map over shared data. Partition by memory source, settings file, and language. Disk records have no TTL; RAM cleanup never deletes them. Switching back restores that language's original baseline.
- Validate format, identity, numbers, text hash, and size; preserve malformed or unknown-version records unchanged. Storage failures retain a process-local snapshot and expose degradation in bilingual diagnostics and rate-limited logs.
- Existing sessions without a durable record establish a new baseline once; lost pre-upgrade text cannot be reconstructed. Storage failure, explicit language changes, or manual file removal can still alter the prefix. Stable text does not guarantee server-side cache retention.
- Keep the DSH `>=0.1.5-rc.1 <0.1.6-0` range, store v4 / settings v3, tool semantics, and zero regular runtime dependencies. Add real process restart, concurrency, eviction, empty-baseline, fork, corruption, permissions, and size-boundary regressions.
- Verify the newest rc is `0.1.5-rc.2` on npm next (latest remains rc.1), pin development SDKs to rc.2, and validate both rc.1/rc.2 with Windows/Linux compilation and the full regression suite.

## [0.7.0] - 2026-09-10

### 中文

- 紧急兼容性发布：开发 SDK 全部锁定 DSH `0.1.5-rc.1`（当前 npm latest；尚无不带后缀的 0.1.5），更新宿主与 peer 版本约束为 `>=0.1.5-rc.1 <0.1.6-0`。旧 DSH 0.1.2 固定使用 Memoir 0.6.2。
- 核验并沿用现有原生会话/设置 slots、Session `snapshotEvents()`、turn-stopping/disposed 事件及工具/系统提示词接口；无需改动既有记忆业务逻辑。
- 新增官方 Session V3 对象的工具来源、蒸馏、持久化和冻结注入回归；同步中英 README、兼容矩阵与 DSH 0.1.5 界面截图。
- 本版不包含原路线图的新功能，不改变 store v4 / settings v3、BM25、自动蒸馏策略或冻结 Hot Memory。DSH 自身会话日志 V3 迁移不等于 Memoir 记忆格式升级；升级 DSH 前应备份 DSH_HOME，迁移后的会话不保证可降级读取。
- 同步纳入 npm 发布后台处理延迟的轮询修复。

### English

- Urgent compatibility-only release: pin development SDKs to DSH `0.1.5-rc.1` (current npm latest; no unsuffixed 0.1.5 yet), with host and peer requirements `>=0.1.5-rc.1 <0.1.6-0`. Keep Memoir 0.6.2 on DSH 0.1.2.
- Validate and retain native Conversation/Settings slots, Session `snapshotEvents()`, turn-stopping/disposed events, and tool/system-prompt interfaces without changing existing memory business logic.
- Add an official Session V3 object regression for tool provenance, distillation, persistence, and frozen injection; update both READMEs, compatibility tables, and the DSH 0.1.5 UI screenshot.
- No planned new features, changes to store v4 / settings v3, BM25, distillation policy, or frozen Hot Memory. DSH Session log V3 migration is separate from Memoir storage. Back up DSH_HOME before upgrading DSH; migrated sessions are not guaranteed readable by older hosts.
- Include the npm background-publication visibility polling fix.

## [0.6.2] - 2026-09-08

### 中文

#### Added

- 自动蒸馏诊断展示有效工作回合、跟踪 Agent 数、最近决策，以及停用、子代理、中止、空闲、已记录、重复、间隔、工具阈值、冷却、提交成功和失败计数；GUI 中英同步。统计仅保存在当前进程，不保存对话正文；提醒提交成功不等于记忆写入成功。
- 收尾提示明确只提炼已验证的稳定决策、可复用经验、后续行动与环境约束，保留否定和适用范围，排除密钥与工具流水日志。

#### Fixed

- 回合去重使用单调水位，防止长会话超过 100 轮后旧回合重新触发；Agent 销毁时清理状态，最多保留 1024 个最近活动 Agent，卸载时释放全部状态。
- 已调用 memoir_update 的回合与 memoir_record 一样跳过自动提醒，避免主动维护记忆后重复收尾。判定仍基于工具调用，不冒充写入确认。
- README 安装命令固定 DSH 0.1.2-rc.1，避免 alpha 标签进入新版本线后安装不兼容宿主。

### English

#### Added

- Bilingual distillation diagnostics show eligible worked turns, tracked agents, latest decision, and counters for disabled, subagent, aborted, idle, already recorded, duplicate, interval, tool threshold, cooldown, submitted, and failed outcomes. Counters are process-local and contain no conversation text; submission does not confirm a memory write.
- Distillation guidance keeps verified stable decisions, reusable lessons, next actions, and environment constraints, preserving negation and scope while excluding secrets and tool transcripts.

#### Fixed

- A monotonic turn watermark prevents replay after 100 turns. Agent disposal releases state; the fallback retains at most 1024 recently active agents and plugin disposal releases all state.
- Turns calling memoir_update now skip reminders like memoir_record. This remains call-based detection rather than a claim of confirmed persistence.
- README installation pins DSH 0.1.2-rc.1 so a moving alpha tag cannot silently select an incompatible release line.

## [0.6.1] - 2026-09-02

> 正式版通过 `v0.6.1` tag 工作流发布至 npm，并同步创建 GitHub Release。
> Formal release published to npm through the `v0.6.1` tag workflow, with a matching GitHub Release.

### 中文

#### Added

- 新增常驻 `记忆浏览 / 记忆设置 / Hot Memory / 诊断` 二级导航；四个功能区独立保留滚动位置，支持左右方向键、Home、End 与标准 ARIA tab 语义。
- 全局记忆按规范化项目路径分组并默认折叠，项目摘要展示 active / archived / superseded 完整计数与最近更新时间；筛选或搜索时仅保留命中项目并自动展开。
- 记忆与项目均按每批 20 项渐进渲染，覆盖 0/1/20/100/1000 条记忆及 50 项目夹具；长正文默认限制六行并可显式展开/收起。
- README 中英文同步加入当前 DSH alpha.5 + dsh-web-all 实机截图，覆盖全局项目折叠、常驻设置导航和会话页滚动到底。

#### Fixed

- 修复设置、Hot Memory 和诊断被长记忆列表推到页面底部的问题；筛选栏固定在浏览功能区顶部，设置保存/恢复按钮保持可达。
- 按 DSH 官方轨迹视图使用的 `data-conversation-composer-overlay` 契约接入会话页，并读取动态 `--dsh-composer-height`，修复长列表撑高宿主、页面滚动冲突以及最后一项被输入框遮挡。
- 兼容 DSH alpha.4 移除公开 `Session.events` 的变更：自动蒸馏活动统计和可信 turn 溯源优先使用 `session.snapshotEvents()`，同时保留 alpha.2/alpha.3 的只读回退。

#### Compatibility

- DSH 兼容范围保持 `>=0.1.2-alpha.2 <0.1.3`，store v4、settings v3、工具协议及零普通运行时依赖均不变；alpha.4 类型编译及当前 alpha.5 完整编译/测试通过。
- 189/189 自动化测试通过；隔离 profile 中 DSH `0.1.2-alpha.5` + `@linxin666/dsh-web-all@0.3.12` 的 Settings 和真实会话浏览器回归通过。测试环境中唯一 503 来自未配置 doctor 服务的 `/api/doctor/status`，Memoir 路由无失败。

### English

#### Added

- Added permanent `Browse / Settings / Hot Memory / Diagnostics` navigation. Each surface retains an independent scroll position, with ArrowLeft/ArrowRight/Home/End keyboard navigation and standard ARIA tab semantics.
- Grouped global memory by canonical project path and collapsed projects by default. Project summaries expose complete active / archived / superseded totals and last-updated time; search or filtering keeps and expands only matching projects.
- Added progressive batches of 20 memories or projects, covered by 0/1/20/100/1000-entry and 50-project fixtures. Long bodies now use a controlled six-line preview with explicit expand/collapse controls.
- Updated both READMEs with current DSH alpha.5 + dsh-web-all screenshots for global project disclosure, permanent Settings navigation, and end-of-list scrolling in a real session.

#### Fixed

- Kept Settings, Hot Memory, and diagnostics directly reachable instead of placing them below an unbounded memory list. Browse filters stay fixed and Settings save/reset actions remain reachable.
- Adopted the native `data-conversation-composer-overlay` contract used by DSH's official Trajectory view and the dynamic `--dsh-composer-height`, fixing host-page scroll contention and final memories being obscured by the composer.
- Adapted to DSH alpha.4 removing public `Session.events`: automatic-distillation activity and trusted turn provenance now prefer `session.snapshotEvents()` while retaining a read-only alpha.2/alpha.3 fallback.

#### Compatibility

- The DSH range remains `>=0.1.2-alpha.2 <0.1.3`; store v4, settings v3, tool contracts, and zero regular runtime dependencies are unchanged. Alpha.4 type compilation and the current alpha.5 full compile/test suite pass.
- All 189 automated tests pass. An isolated DSH `0.1.2-alpha.5` + `@linxin666/dsh-web-all@0.3.12` profile passed Settings and real-session browser regression. The only 503 in that fixture came from the unconfigured `/api/doctor/status`; no Memoir route failed.

## [0.6.0] - 2026-08-31

### 中文

#### Added

- 正式适配 npm 已发布的 DeepSeek Harness `0.1.2-alpha.2`：通过原生 `conversation.view` 与 `settings.section` 注册「记忆」会话视图和设置分区，完整保留 CRUD、生命周期、可信溯源、相似记忆治理、BM25、Hot Memory、自动蒸馏、诊断和实时设置。
- 新增 DSH alpha manifest、原生 slot、真实 alpha.2 类型契约、`DSH_HOME` 路径边界及发布包回归；客户端不再依赖本地手写的 slot/session 接口。
- 完成 Issue #8：新增可实时切换的 `language: zh | en`（默认 `zh`），覆盖 Agent 可见的工具描述与参数、系统注入、自动蒸馏提示、工具结果、Hot Memory、`PROJECT_MEMORY.md` 标题以及校验、治理和路由错误；GUI 页面语言与 Agent 输出语言可独立选择。

#### Changed

- 移除 alpha 已删除的 `dsh-client-runtime`、旧 UI slots 与 DOM 选择器挂载；布局、导航、作用域和卸载由 DSH 原生 shell 管理。开发依赖统一锁定 `@deepseek-ai/dsh-* 0.1.2-alpha.2`，`dsh.engines.dsh` 明确要求 `>=0.1.2-alpha.2 <0.1.3`。
- store 与 settings 默认路径完整遵守 `DSH_HOME`，未设置或空白时回退到 `~/.dsh`；store v4 不变，settings v3 懒兼容 v1/v2，既有记忆与 `PROJECT_MEMORY.md` 不迁移、不清空。
- 将此前仅源码验证的 alpha 适配提升为正式 `dsh-memoir@0.6.0` npm/tag/Release；DSH `0.1.1-rc.2` 用户继续固定使用 `dsh-memoir@0.5.6`。
- 重构中英双语 README：首屏突出 npm 安装、local-first、零捆绑运行时依赖、有界缓存友好 Hot Memory、BM25 召回/缓存、来源和生命周期，并更新 alpha.2 兼容矩阵、自动蒸馏语义、FAQ 与 Agent 搜索元数据。

### English

#### Added

- Added formal compatibility with the npm-published DeepSeek Harness `0.1.2-alpha.2`: Memoir now registers native Memory Conversation and Settings surfaces through `conversation.view` and `settings.section`, retaining CRUD, lifecycle, trusted provenance, similar-memory governance, BM25, Hot Memory, automatic distillation, diagnostics, and live settings.
- Added regressions for the DSH-alpha manifest, native slots, real alpha.2 type contracts, the `DSH_HOME` path boundary, and the packed release. Client compilation no longer relies on locally retyped slot/session interfaces.
- Completed Issue #8 with live `language: zh | en` selection (default `zh`) across agent-visible tool descriptions and parameters, system injection, distillation prompts, tool results, Hot Memory, `PROJECT_MEMORY.md` headings, and validation, governance, and route errors. GUI locale and agent-output language can be selected independently.

#### Changed

- Removed the alpha-deleted `dsh-client-runtime`, legacy UI slots, and selector-based DOM mounting. The native DSH shell now owns layout, navigation, scope, and unload lifecycle. Development packages are pinned to `@deepseek-ai/dsh-* 0.1.2-alpha.2`, while `dsh.engines.dsh` requires `>=0.1.2-alpha.2 <0.1.3`.
- Store and settings defaults now fully honor `DSH_HOME`, falling back to `~/.dsh` only when unset or blank. Store v4 remains unchanged, settings v3 lazily accepts v1/v2, and existing memory plus `PROJECT_MEMORY.md` are neither migrated nor reset.
- Promoted the former source-only alpha validation into the formal `dsh-memoir@0.6.0` npm/tag/Release. DSH `0.1.1-rc.2` users remain on the pinned `dsh-memoir@0.5.6` compatibility line.
- Reworked the bilingual README to lead with npm installation, local-first storage, zero bundled runtime dependencies, bounded cache-friendly Hot Memory, BM25 recall/cache, provenance, and lifecycle, with an alpha.2 compatibility matrix, precise distillation semantics, FAQ, and agent-search metadata.

## [0.5.6] - 2026-08-27

### 中文

#### Added

- 存储格式升级为 v4：每条记忆可保存可信 `source: { sessionId, turnId }`；旧版顶层 `sessionId` 在读取时懒兼容，启动不会改写用户数据。Web 面板展示来源，支持复制标识并尽力跳转至原会话/turn。
- `memoir_record` 与 Web 新增写入前相似记忆治理：复用现有倒排 BM25 候选集，并融合标题相似度与 Token Jaccard；只提示疑似重复/冲突，不自动删除、合并或覆盖。
- 新增显式 `update` / `supersede` / `force-record` 处理协议，以及分数组成和候选理由；目标必须属于当前候选集。中英文、代码标识符与路径固定集覆盖阈值回归。
- 新增 store v3→v4、可信 turn 关联、来源防伪、相似候选、三种治理动作、设置卡契约和单滚动容器回归；完整测试维持 171 项并扩大断言覆盖。

#### Fixed

- Settings → Web UI 插件中的 Memoir 设置项改为与 dsh-web-ui 其他插件相同的卡片、标题/描述、14px 箭头和展开分隔结构，并默认折叠。
- 记忆面板改为一个纵向滚动所有者，列表、记忆设置、Hot Memory 预览和诊断位于同一滚动流；移除内部设置/预览滚动区，修复展开后互相遮挡且无法继续向下滚动的问题。

#### Changed

- tag 发布始终优先使用 npm Trusted Publishing (OIDC)；仓库 `NPM_TOKEN` 仅在 OIDC 失败且目标版本尚未发布时作为一次性配置回退，过期 token 不再压过正常 OIDC 发布。
- 移除已迁入 `pnpm-workspace.yaml` 的旧 `package.json#pnpm.onlyBuiltDependencies` 配置，避免 pnpm 11 的废弃警告；继续保持零普通运行时依赖与 DSH `0.1.1-rc.2` 基线。

### English

#### Added

- Upgraded the store to format v4 with trusted `source: { sessionId, turnId }` metadata. Legacy top-level `sessionId` values are lifted lazily without rewriting user data at startup. The Web panel exposes provenance, copying, and best-effort session/turn navigation.
- Added pre-write similar-memory governance to `memoir_record` and the Web UI. It reuses the inverted-index BM25 candidate set, then combines title similarity and Token Jaccard; suspected duplicates/conflicts are surfaced without automatic deletion, merging, or overwrite.
- Added the explicit `update` / `supersede` / `force-record` protocol with score components and explainable reasons. Resolution targets must belong to the current candidate set, with calibrated Chinese, English, code-identifier, and path fixtures.
- Added v3→v4 store, trusted-turn correlation, provenance anti-spoofing, similarity, all three resolution actions, Settings-card contract, and single-scroll-owner regressions. The complete suite remains 171 tests with broader assertions.

#### Fixed

- Reworked the Memoir item under Settings → Web UI Plugins to use the same card, title/description hierarchy, 14px chevron, and expanded divider as the other dsh-web-ui plugins; it is collapsed by default.
- Made the Memory panel use one vertical scroll owner for the list, settings, Hot Memory preview, and diagnostics. Nested settings/preview scrollers were removed, fixing overlap and the inability to continue scrolling after expansion.

#### Changed

- Tag releases now always try npm Trusted Publishing (OIDC) first. The repository `NPM_TOKEN` is used only through an ephemeral fallback config when OIDC fails and the target version is still unpublished, so an expired token cannot override a healthy OIDC path.
- Removed the obsolete `package.json#pnpm.onlyBuiltDependencies` setting already represented in `pnpm-workspace.yaml`, eliminating the pnpm 11 deprecation warning while retaining zero regular runtime dependencies and the DSH `0.1.1-rc.2` baseline.

## [0.5.5] - 2026-08-24

### 中文

#### Fixed

- 修复样式所有权误判：页面中其他 `style[data-plugin="dsh-memoir"]` 不再阻止记忆插件注入自己的样式；改用唯一 `data-dsh-memoir-style` 标记，并在插件卸载时只移除自身样式。
- 侧栏「记忆」入口精确对齐 dsh-web-ui-all 0.3.x 的任务看板/技能中心契约：宽屏 36px 行高、10px 水平内边距、24px 图标盒、18px SVG；收起态统一为 36px 圆形按钮和 12px 行间距。

#### Changed

- 面板与侧栏视觉迁至 `--dsw-alias-*` / `--dsw-specific-*` / `--dsw-font-family` 设计令牌（保留独立安装回退），面板框架、标签页、按钮、表单与条目卡片与 dsh-ssh、dsh-task-board、dsh-skill-explorer 同族。
- 中心列接管规则与 dsh-ssh / dsh-task-board 对齐；通用激活协议只广播 `memoir` 自身身份，避免重入的兄弟身份事件把刚打开的 controller 立即关闭。

#### Added

- 新增样式标记冲突、宽屏/收起态侧栏几何与面板激活状态一致性回归测试，并同步 README 中英文的 v0.5.5 实机侧栏截图。

### English

#### Fixed

- Fixed stylesheet ownership detection: an unrelated `style[data-plugin="dsh-memoir"]` no longer prevents Memoir from mounting its own CSS. A unique `data-dsh-memoir-style` marker is used, and unload removes only the owned stylesheet.
- Matched the dsh-web-ui-all 0.3.x task-board/skill-center sidebar contract exactly: 36px rows, 10px horizontal padding, a 24px icon box, and an 18px SVG when expanded; the collapsed rail uses a 36px circular control with 12px row spacing.

#### Changed

- Moved the panel and sidebar onto the `--dsw-alias-*` / `--dsw-specific-*` / `--dsw-font-family` design tokens (with standalone fallbacks), bringing the frame, tabs, buttons, forms, and cards in line with dsh-ssh, dsh-task-board, and dsh-skill-explorer.
- Aligned center-column takeover with dsh-ssh / dsh-task-board. The shared activation protocol emits only Memoir's own identity, avoiding re-entrant sibling events that immediately closed the controller that had just opened.

#### Added

- Added regressions for stylesheet-marker collisions, expanded/collapsed sidebar geometry, and panel activation-state consistency, plus a current v0.5.5 sidebar screenshot to both READMEs.

## [0.5.4] - 2026-08-23

### 中文

#### Added

- 完成 v0.5.4 GUI 覆盖：新增与编辑表单支持重要度、置顶、标签和显式替代关系；条目卡展示这些元数据，并增加 section 筛选。
- 将「记忆设置」扩展为完整运行时配置，覆盖 agent 注入、自动蒸馏、Hot Memory 预算、召回条数、会话快照和 BM25 查询缓存。
- 同一双语设置卡同时接入记忆面板与 Settings → Web UI 插件；跟随 DSH 页面语言在中文和英文之间即时切换，无需刷新。
- 侧栏、面板容器和关键部件新增 `data-dsh-plugin="memoir"` / `data-dsh-part` 语义属性，适配 dsh-web-ui v0.3 皮肤契约。
- 新增 GUI 挂载、整棵 sidebar shell 重建、设置 v1→v2 兼容、实时容量收缩和客户端语义契约测试；测试总数增至 160 项。
- README 中英文同步加入 v0.5.4 记忆管理、中文设置和英文设置实机截图。

#### Changed

- `~/.dsh/dsh-memoir.settings.json` 升级为设置格式 v2；旧 v1 自动蒸馏覆盖继续只读兼容，首次保存时才写成 v2。
- Hot Memory 预算、`memoir_read` 默认/最大条数、快照 LRU 与查询 LRU 现在实时读取设置；缩小容量会立即淘汰最旧项，已冻结会话快照保持不变。
- `announceToAgent=false` 时系统提示提供器返回空内容，但仍从可信 assembly 记录活动 cwd，避免关闭注入后破坏新工作区的 GUI 写入授权。
- 侧栏挂载改为幂等、自愈且持续观察整棵 shell 重建；面板通过通用 `dsh-panel-activate` 事件关闭，不再硬编码兄弟插件名称。

#### Compatibility

- 保持 DeepSeek Harness `0.1.1-rc.2` 基线、记忆 store format v3、零普通运行时依赖以及既有自动蒸馏默认行为。

### English

#### Added

- Completed v0.5.4 GUI coverage: add/edit forms now support importance, pinning, tags, and explicit replacement relationships; entry cards expose the metadata and a section filter was added.
- Expanded Memory Settings to the complete runtime policy: agent injection, auto-distill, Hot Memory budgets, recall counts, session snapshots, and the BM25 query cache.
- Mounted the same bilingual settings card in the Memory panel and Settings → Web UI Plugins; it follows the DSH page language and switches between Chinese and English without a reload.
- Added `data-dsh-plugin="memoir"` / `data-dsh-part` semantic attributes to the sidebar, panel host, and key surfaces for the dsh-web-ui v0.3 skin contract.
- Added coverage for GUI mounting, whole-sidebar-shell rebuilds, settings v1→v2 compatibility, live capacity shrinking, and client semantic contracts; the suite now contains 160 tests.
- Updated both READMEs with current v0.5.4 memory-management, Chinese-settings, and English-settings screenshots.

#### Changed

- Upgraded `~/.dsh/dsh-memoir.settings.json` to settings format v2. Existing v1 auto-distill overrides remain readable and are rewritten only on the next explicit save.
- Hot Memory budgets, `memoir_read` default/maximum counts, snapshot LRU, and query LRU now read live settings. Shrinking a capacity evicts the oldest entries immediately while frozen session snapshots remain unchanged.
- With `announceToAgent=false`, the prompt provider emits no content but still observes trusted assembly cwd values, preserving GUI write authorization for new workspaces.
- Sidebar mounting is now idempotent, self-healing, and retained across whole-shell rebuilds. The panel closes for any sibling `dsh-panel-activate` event instead of hard-coding plugin names.

#### Compatibility

- Kept the DeepSeek Harness `0.1.1-rc.2` baseline, memory store format v3, zero regular runtime dependencies, and the existing auto-distill defaults.

## [0.5.3] - 2026-08-22

### 中文

#### Added

- Web 记忆面板新增「自动蒸馏设置」，支持启停 auto-distill，并编辑 worked-turn 间隔、冷却分钟数和最低工具调用数。
- 新增同源 `GET` / `PUT` / `DELETE /api/dsh-memoir/settings`：严格校验 JSON 设置，以原子写入方式持久化到 `~/.dsh/dsh-memoir.settings.json`，也可删除覆盖并恢复启动配置。
- 新增设置存储、路由、客户端 API、动态生命周期和中英双语界面的测试；测试总数增至 154 项。

#### Changed

- 自动蒸馏监听器现在逐回合读取实时策略，Web 保存后无需重启即可作用于后续 turn；关闭 auto-distill 时监听器保持惰性，以支持面板即时重新启用。
- `cordis.patch.yml` 的 auto-distill 字段继续作为启动默认值；只有用户从 Web 保存后才建立持久化覆盖，恢复操作会回到本次挂载时解析出的 profile 值。

#### Compatibility

- 保持 DeepSeek Harness `0.1.1-rc.2` peer/dev 基线和既有 `1 / 0 / 1` 默认行为；记忆 store 格式仍为 v3，未迁移或改写用户记忆数据。

### English

#### Added

- Added Auto-distill Settings to the Memory panel, including enable/disable, worked-turn interval, cooldown minutes, and minimum tool-call controls.
- Added same-origin `GET` / `PUT` / `DELETE /api/dsh-memoir/settings` routes with strict JSON validation, atomic persistence to `~/.dsh/dsh-memoir.settings.json`, and reset-to-startup behavior.
- Added coverage for settings persistence, routes, client APIs, live lifecycle updates, and bilingual UI copy; the suite now contains 154 tests.

#### Changed

- The auto-distill listener now reads the live policy on every turn, so Web saves affect subsequent turns without a restart. A disabled listener remains inert and can be re-enabled immediately from the panel.
- The auto-distill fields in `cordis.patch.yml` remain startup defaults. A persistent override is created only after a Web save, and reset returns to the profile values resolved for the current mount.

#### Compatibility

- Kept the DeepSeek Harness `0.1.1-rc.2` peer/development baseline and the existing `1 / 0 / 1` defaults. The memory store remains format v3 with no migration or rewrite of user memory data.

## [0.5.2] - 2026-08-22

### 中文

#### Added

- 完成 Issue #5：新增 `autoDistillEvery`、`autoDistillCooldownMin`、`autoDistillMinTools`，可按 worked-turn 间隔、时间冷却和工具调用阈值共同控制自动收尾提醒。
- auto-distill 状态按 agent 隔离；重复 turn 不重复计数，冷却仅在 steer 成功后启动，并继续排除 idle、aborted、subagent 和已调用 `memoir_record` 的 turn。
- diagnostics、双语配置文档及单元/集成测试覆盖新增频率参数。

#### Compatibility

- peer/dev 依赖升级并验证兼容 DeepSeek Harness `0.1.1-rc.2`；默认值 `1 / 0 / 1` 保持既有每个 worked turn 提醒一次的行为。

### English

#### Added

- Completed Issue #5 with `autoDistillEvery`, `autoDistillCooldownMin`, and `autoDistillMinTools`, combining worked-turn intervals, time cooldowns, and tool-call thresholds for automatic distillation reminders.
- Isolated auto-distill state per agent, prevented duplicate-turn counting, started cooldown only after a successful steer, and retained the idle, aborted, subagent, and prior-`memoir_record` exclusions.
- Added the new frequency settings to diagnostics and bilingual configuration docs, with unit and integration coverage.

#### Compatibility

- Upgraded peer and development dependencies and verified compatibility with DeepSeek Harness `0.1.1-rc.2`; defaults `1 / 0 / 1` preserve the existing reminder-after-every-worked-turn behavior.

## [0.5.1] - 2026-08-20

### 中文

#### Changed

- 完成 Issue #1 生命周期核心能力：新增 `memoir_update`，支持保留原 id/创建时间地编辑条目，并通过 `status`、`supersedes` 管理过时结论。
- Web 面板支持编辑分类、标题、正文，以及置顶、标记 superseded、归档和恢复；所有变更继续同步 `PROJECT_MEMORY.md`。
- 为生命周期更新、替代关系、工具注册和面板 PATCH 路由补充测试。

### English

#### Changed

- Delivered the core lifecycle portion of Issue #1: added `memoir_update` to edit an entry while preserving its id and creation time, and to manage outdated conclusions with `status` and `supersedes`.
- The Web panel now edits section, title, and content, and supports pinning, marking entries superseded, archiving, and restoring; changes continue to regenerate `PROJECT_MEMORY.md`.
- Added coverage for lifecycle updates, superseding relationships, tool registration, and the panel PATCH route.

## [0.5.0] - 2026-08-20

### 中文

#### Added

- 引入兼容 DSH `0.1.0-rc.8` 的 Memory Lifecycle：记忆条目支持 `importance`、`pinned`、`status`、`supersedes` 和 `tags`。
- 支持 `active`、`superseded`、`archived` 生命周期状态；默认读取 active 条目，并提供归档、恢复和 supersede 操作。
- 旧版 v2 store 在读取时兼容迁移到 v3 语义，首次写入时再持久化新字段，不在启动时改写用户文件。
- GUI 增加状态筛选、置顶、归档和恢复操作；排序同时考虑相关性、重要性和置顶状态。

#### Changed

- `memoir_read(scope: 'all')` 对跨项目结果去重，并统一使用 active 默认筛选和全局排序。
- 改进跨进程锁：记录 PID、创建时间和 nonce；仅在锁超时且持有进程已退出时回收，异常锁内容默认安全失败。
- GET 路由不再信任浏览器提交的 workspace 路径；写操作继续使用受授权的活动工作区约束。
- 修复收起侧边栏时仍显示“记忆”文字的问题，并调整记忆入口在窄 rail 中的布局。
- 修复记忆面板在 source-run CSS Modules Web shell 中的挂载位置。

#### Compatibility

- peer/dev 依赖升级到 DSH `0.1.0-rc.8`。
- 保持 v2 store 数据可读，未引入自动删除或隐式 supersede。

### English

#### Added

- Added the Memory Lifecycle compatible with DSH `0.1.0-rc.8`, including `importance`, `pinned`, `status`, `supersedes`, and `tags`.
- Added `active`, `superseded`, and `archived` states with active-only default reads and explicit archive, restore, and supersede operations.
- Added v2-to-v3 compatibility migration that persists new fields on the first write instead of rewriting files at startup.
- Added GUI status filtering, pinning, archiving, and restoring; ranking now considers relevance, importance, and pin state.

#### Changed

- Deduplicated `memoir_read(scope: 'all')` results and unified active filtering with global ranking.
- Hardened the cross-process lock with pid, creation time, and nonce metadata, and conservative stale-lock reclamation.
- Stopped GET routes from trusting browser-supplied workspace paths while keeping writes constrained to authorized workspaces.
- Fixed the collapsed-sidebar “Memory” label and adjusted the narrow-rail layout.
- Fixed the memory panel mount location in the source-run CSS Modules Web shell.

#### Compatibility

- Upgraded peer and development dependencies to DSH `0.1.0-rc.8`.
- Kept v2 store data readable without automatic deletion or implicit superseding.

## [0.4.3] - 2026-08-18

### 中文

#### Added

- 增加基于版本 tag 的 npm 发布工作流，发布前校验 tag 与 `package.json` 版本一致。
- 增加跨平台损坏备份文件名测试，覆盖 Windows 与 Unix 路径差异。

#### Changed

- 完成 npm registry 发布准备和 0.4.3 版本元数据整理。

### English

#### Added

- Added a tag-based npm publishing workflow that verifies the tag matches the `package.json` version before publishing.
- Added cross-platform corrupted-backup filename tests covering Windows and Unix path differences.

#### Changed

- Completed npm registry release preparation and 0.4.3 version metadata cleanup.

## [0.4.2] - 2026-08-17

### 中文

#### Added

- 完成 Cache & Retrieval Consolidation：统一排序召回、Hot Memory、查询缓存和诊断信息。
- 增加检索索引、查询缓存、最近查询、会话快照和 Hot Memory 的可观测指标。
- GUI 搜索与 `memoir_read` 共用 RetrievalEngine，并增加 Hot Memory Inspector 和 retrieval diagnostics。

#### Changed

- Hot Memory 使用配额式选择，保证近期状态有最低保留量，并按重要性和类别填充预算。
- 会话快照按稳定 session identity 冻结；缺少唯一身份时不冻结，避免跨会话复用旧快照。
- store 写入使用跨进程文件锁，并在临界区内重新读取磁盘内容，避免并发 DSH 进程互相覆盖。
- Windows 项目路径使用大小写不敏感的 canonical key，同时保留展示路径原始大小写。
- BM25 检索改进长度归一化、词频、全局 Top-K 和输出预算处理；查询缓存采用 epoch 感知的 LRU。
- GUI 写 API 增加 workspace authorization，浏览器提交的任意绝对路径不再自动获得写权限。

### English

#### Added

- Completed Cache & Retrieval Consolidation: unified ranked recall, Hot Memory, query caching, and diagnostics.
- Added observable metrics for the retrieval index, query cache, recent queries, session snapshots, and Hot Memory.
- Unified GUI search and `memoir_read` on RetrievalEngine, with Hot Memory Inspector and retrieval diagnostics.

#### Changed

- Hot Memory now uses quota-based selection with a recent-state floor, then fills the budget by importance and section.
- Session snapshots freeze on a stable session identity; without one, freezing is skipped to avoid cross-session reuse.
- Store writes use a cross-process file lock and reload disk contents inside the critical section to prevent lost updates.
- Windows project paths use a case-insensitive canonical key while preserving display casing.
- Improved BM25 length normalization, term frequency, global Top-K, and output budgeting; query caching is epoch-aware LRU.
- Added workspace authorization to the GUI write API so arbitrary browser-submitted absolute paths do not gain write access.

## [0.4.1] - 2026-08-17

### 中文

#### Added

- 增加本地 tokenizer 和倒排索引。
- `memoir_read` 支持 BM25 相关性排序和 ranked recall，并提供查询缓存能力。
- 增加 ranked-recall benchmark、配置说明和版本发布文档。

### English

#### Added

- Added a local tokenizer and inverted index.
- Added BM25 relevance ranking and ranked recall to `memoir_read`, with query-cache support.
- Added a ranked-recall benchmark, configuration documentation, and release documentation.

## [0.4.0] - 2026-08-17

### 中文

#### Added

- 增加有预算上限的 Hot Memory selector。
- 增加按 session 冻结的 memory snapshot，并自动注入 system prompt。
- GUI 增加 memory diagnostics、benchmark 和相关文档。

#### Changed

- `memoir_read` 增加 `limit` 和 `detail` 控制，继续保持有界输出。

### English

#### Added

- Added a budget-bounded Hot Memory selector.
- Added session-frozen memory snapshots and automatic system-prompt injection.
- Added memory diagnostics, benchmarks, and related documentation to the GUI.

#### Changed

- Added `limit` and `detail` controls to `memoir_read` while keeping output bounded.

## [0.3.1] - 2026-08-17

### 中文

#### Changed

- 增加 store snapshot cache，减少重复磁盘读取。
- 去除重复的 project-memory 写入。
- 对读取输出、prompt 文本和 tool 文本增加长度边界，避免无界增长。

### English

#### Changed

- Added a store snapshot cache to reduce repeated disk reads.
- Removed duplicate project-memory writes.
- Added length bounds to read output, prompt text, and tool text to prevent unbounded growth.

[Unreleased]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/compare/v0.9.1...HEAD
[0.9.1]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.9.1
[0.7.1]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.7.1
[0.7.0]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.7.0
[0.6.2]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.6.2
[0.6.1]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.6.1
[0.6.0]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.6.0
[0.5.6]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.5.6
[0.5.5]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.5.5
[0.5.4]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.5.4
[0.5.3]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.5.3
[0.5.2]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.5.2
[0.5.1]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.5.1
[0.5.0]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.5.0
[0.4.3]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.4.3
[0.4.2]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.4.2
[0.4.1]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.4.1
[0.4.0]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.4.0
[0.3.1]: https://github.com/Qinling-Melon-Farmers/dsh-memoir/releases/tag/v0.3.1
