# WenJaper Liquid Glass — Phase 1.3 提交边界整理与发布准备报告

> 阶段性质：**只读检查 + 计划报告**。本阶段未执行任何 Git 写操作（add/commit/push/merge/rebase），未修改任何源码/CSS/契约，未删除/移动/重命名任何文件，未改 `.gitignore`，未清理浏览器缓存，未部署。唯一新增文件为本报告。
> 采集时间：2026-12-01 18:34 GMT+8。所有结论均标注证据来源或标记为推测/BLOCKED。
> 前置依据：Phase 1.2 已确认 B1 与三项 CSS 改动（A/B/C）及 design/ v2.1 契约的批准状态。

---

## 1. 当前版本基线

| 项 | 值 | 证据 |
|---|---|---|
| 当前分支 | `fix/liquid-glass-local-repair` | `git branch --show-current` |
| HEAD | `b5e8365a93d0f91dcb446098a0a4ec84eb0b5860` | `git rev-parse HEAD` |
| main | `b5e8365a93d0f91dcb446098a0a4ec84eb0b5860` | `git rev-parse main` |
| origin/main | `b5e8365a93d0f91dcb446098a0a4ec84eb0b5860` | `git rev-parse origin/main` |
| 上游分支 | `origin/fix/liquid-glass-local-repair` | `git rev-parse --abbrev-ref @{u}` |
| 本地 vs 上游 | ahead 0 / behind 0（完全同步） | `git rev-list --left-right --count @{u}...HEAD` → `0 0` |
| 本地 vs origin/main | ahead 0 / behind 0（同一 commit） | `git rev-list --left-right --count origin/main...HEAD` → `0 0` |

**工作树差异（已跟踪文件）**：仅 2 个文件修改，`git diff --stat` = `main.js | 19 +—`、`style.css | 15 +—`（20 insertions / 14 deletions）；`index.html` 零差异。`git diff --check` 通过（exit 0），无空白错误。

**未跟踪文件（5 项）**：4 份 Phase 0/1 报告 + `PHASE1_MATERIAL_LAB/` + `design/`（后两者为目录，见 §2.2、§4）。

**与 Phase 1.2 报告一致性**：hash、分支、差异文件集合、CSS 三项改动内容、B1 单 hunk 均与 `LIQUID_GLASS_PHASE1_2_FINAL_AUDIT.md` 记录一致，无新增未报告差异（见 §7）。

---

## 2. 正式源码和设计契约盘点

### 2.1 正式源码（3 个文件）

| 文件 | 当前差异 | 与 Phase 1.2 是否一致 | 备注 |
|---|---|---|---|
| `index.html` | 无差异（与 origin/main 逐字节一致） | ✅ 一致 | 240 行 CRLF；SDF 载体 `svg.svg-defs > defs#sdf-defs`（:19-20）、脚本 `<script src="main.js" defer>`（:238）均在 |
| `main.js` | 1 个 hunk：`buildSdfMap()` 角部切向权重（当前工作树 :378-388） | ✅ 一致 | 1133 行 CRLF；`node --check` 通过；4 个 filter ID 齐全（`sdf-lens`/`sdf-lens-menu`/`sdf-lens-theme`/`sdf-lens-totop`）；主题键 `wenjaper-theme`（:18） |
| `style.css` | 3 处改动：A 主题按钮内容驱动尺寸（:438-441）、B section-muted 暖灰（:542-550）、C coarse 档 `min-height:44px`（:808-812） | ✅ 一致 | 836 行 CRLF；三项改动均有 2026-12-01 用户裁决内联注释 |

**main.js 改动实质**（唯一 hunk）：将 `if (Math.abs(px) > Math.abs(py))` 硬切换分支替换为 `const denom = qx*qx + qy*qy || 1e-6` 连续权重方案（`wVertical = qx²/denom`、`wHorizontal = qy²/denom`）。法向位移、REFRACTION 参数、SDF 尺寸/margin、filter 构造、UA 降级、RO/matchMedia/rAF 均未变（Phase 1.2 已哈希复核，本报告未重跑但确认 diff 文本一致）。

**style.css 三项改动范围**（相对 origin/main）：
- **A**：删除 `.hero-visual .theme-toggle { width:100%; justify-content:space-between; padding:12px 16px; }`，改为内容驱动尺寸（保留原注释位置，新增裁决说明）。影响几何（按钮宽度/内距），已获批准。
- **B**：`.section-muted` 背景由冷灰蓝 `rgba(241,245,249,...)` 改为暖灰 `rgba(229,226,219,...)`（与 `--line #e5e2db` 同源）。仅背景材质，不影响几何；可能影响玻璃背景采样色温（推测，未做 A/B）。
- **C**：`@media (max-width:900px)` coarse 档内新增 `.theme-toggle { min-height:44px; }`（含注释）。影响几何（触控高度），已获批准。

### 2.2 正式设计契约（design/ 下 3 个文件，全部未跟踪）

| 文件 | 大小 | 行数 | 作用 |
|---|---|---|---|
| `design/PROJECT_DESIGN_CONTRACT_v2.1.md` | 46,829 B | 405 | v2.1 正式契约，2026-12-01 经批准生效，替代 v2.0（v2.0 原文件保留） |
| `design/CONTRACT_V2.1_DECISION_RECORD.md` | 9,537 B | 77 | 十二项裁决记录 + 合入执行记录（§六） |
| `design/CONTRACT_V2.1_FINAL_PENDING.md` | 2,288 B | 11 | 最终待确认清单（3 项均标记已消解/已完成） |

**相互引用**：三者形成完整引用链——正式契约文件头明确引用裁决记录与待确认清单（`design/PROJECT_DESIGN_CONTRACT_v2.1.md:3`），裁决记录 §六引用正式契约的创建（`CONTRACT_V2.1_DECISION_RECORD.md:6,73-74`），待确认清单第 1 项引用正式契约合入（`CONTRACT_V2.1_FINAL_PENDING.md:7`）。三者是同一治理事件（v2.1 合入）的成套产物。

**与当前源码是否冲突**：核心锚点一致——`defs#sdf-defs`（index.html:20）、四个 filter ID、主题键 `wenjaper-theme`（main.js:18）、900px 分档（main.js）、`.theme-toggle` 位于 `.theme-control` 内等契约引用均与源码吻合。契约 §11 如实记录的两个实现缺口（导航六项 title 唯一提示、`.project-tag` 无样式）本阶段复核仍存在（style.css:606 仅注释提及 `.project-tag`，无实际规则），但这是契约自身标注的「未满足/批次①整改项」，不是新旧文件之间的冲突，也不是本次提交应处理的内容。

**是否同批提交建议**：**建议三者作为同一提交单元纳入**（Commit C，见 §5）。理由是引用链完整、生效声明互相支撑，拆开会留下悬空引用。注意：v2.0 原文件（`PROJECT_DESIGN_CONTRACT_v2.0_DRAFT.md`，已跟踪于根目录）按契约 §13 要求**保持原样、不覆盖不修改不删除**，本方案不涉及它。

---

## 3. 报告文件归档建议

工作区根目录共 32 份 `.md`（其中 28 份已跟踪、4 份 Phase 0/1 报告未跟踪）。分类如下。

### 3.1 本次专项新增（未跟踪，需决定归属）

| 文件 | 大小 | 作用 | 长期保留 | 建议位置 / 提交归属 |
|---|---|---|---|---|
| `LIQUID_GLASS_PHASE0_AUDIT.md` | 31,904 B | 现状只读审计、五维分析、参考项目对比、Phase 1 建议 | 是 | 根目录保留；**Commit C**（研究档案，见 §6 说明为何不默认排除） |
| `LIQUID_GLASS_PHASE1_MATERIAL_PROPOSAL.md` | 18,188 B | 纯材质 A/B/C/D/E 实验方案与结论 | 是 | 根目录保留；**Commit C** |
| `LIQUID_GLASS_PHASE1_1_B1_IMPLEMENTATION_REPORT.md` | 13,764 B | B1 正式实施的差异/验证/性能/截图证据 | 是 | 根目录保留；**Commit C** |
| `LIQUID_GLASS_PHASE1_2_FINAL_AUDIT.md` | 19,886 B | Phase 1.1 独立复核与基线裁决建议 | 是 | 根目录保留；**Commit C** |
| `LIQUID_GLASS_PHASE1_3_RELEASE_PREPARATION.md`（本报告） | — | 提交边界、目录分类、发布准备 | 是 | 根目录保留；建议随 Commit C 或单独归档 |

### 3.2 历史已跟踪报告（28 份，无需本次处理）

已在 Git 中，随既有版本历史保留即可，本阶段不涉及：
- 契约/规范类：`PROJECT_DESIGN_CONTRACT.md`、`PROJECT_DESIGN_CONTRACT_v2.0_DRAFT.md`、`DESIGN_SYSTEM_SPEC.md`、`SITE_ARCHITECTURE_AUDIT.md`
- Liquid Glass 设计/技术类：`LIQUID_GLASS_AUDIT.md`、`LIQUID_GLASS_DESIGN_SYSTEM.md`、`LIQUID_GLASS_MOTION_SPEC.md`、`LIQUID_GLASS_TECHNICAL_PLAN.md`、`LIQUID_GLASS_PROTOTYPE_REPORT.md`
- Phase 2.5/2.6/3 与修复类：`PHASE25_*`、`PHASE26_FIX_REPORT.md`、`PHASE3_*`、`PHASE0_FINAL_REVIEW.md`、`REPAIR_PHASE*`、`MOBILE_*`、`TASK3_MATERIAL_PROPOSAL.md`、`CAPABILITY_UPGRADE_REPORT.md`、`D1_ASSET_INVENTORY.md`、`IMPLEMENTATION_PLAN.md`、`README.md`
- prototype 下 2 份已跟踪报告（不在根目录）

**归档原则建议**（仅建议，本阶段不执行）：若后续希望减少根目录杂乱，可考虑将 Phase 0/1 系列报告移入 `docs/liquid-glass/` 之类目录——但**移动/重命名属文件操作，需单独批准**，本方案不将其纳入任何提交单元，保持当前根目录位置。

---

## 4. 实验目录分类与空间统计

`PHASE1_MATERIAL_LAB/` 总计 **3,475 个文件 / 271.9 MB**（`du -sh` 显示 277M，差异为du按块计）。按五类划分如下。**本节仅为分类清单，未删除、移动任何文件。**

### 4.1 五类汇总

| 类别 | 文件数 | 占用 | 具体目录 | 长期保留 | 纳入 Git |
|---|---:|---:|---|---|---|
| ① 核心证据（JSON） | 12 | 435.5 KB | `geometry/`、`phase11/geometry/` | 建议保留 | 建议**选择性**纳入（见 §6） |
| ② 可复现脚本 | 13 | 68.1 KB | 根目录 + `phase11/` 下 `*.py`/`*.mjs` | 建议保留 | 建议选择性纳入研究归档 |
| ③ 关键截图 | 35 | 7.93 MB | `screenshots/diagnostic/`、`phase11/screenshots/` 的 `compare-*` + `diag-*`、3 张综合对照 | 建议保留 | 研究归档可选（体积可接受） |
| ④ 中间产物 | 78 | 37.48 MB | `base/`、`variants/`、`phase11/before|after/`（源码快照 30 个 1.18 MB）+ 原始全屏截图 48 个 36.33 MB | 无长期价值 | **不建议** |
| ⑤ 运行缓存 | 2,327 | 149.3 MB | 5 个 `edge-profile*` 目录 | 无价值（浏览器缓存/会话数据） | **禁止**纳入 |

### 4.2 各类明细与判断依据

**① 核心证据（12 个 JSON，435.5 KB）**
- `geometry/geometry.json`（302 KB）、`geometry/geometry_report.json`、`geometry/pixel_report.json`
- `phase11/geometry/`：`corner_verify.json`、`geometry.json`、`geometry_report.json`、`pixel_report.json`、`microbenchmark.json`、`performance_report.json`、`timings.json`、`timing_extra.json`、`fallback_firefox_ua.json`
- 判断依据：这些是 Phase 1/1.1 报告中所有关键数字的**可复核来源**（972 断言、四角跳变、微基准、filter 数、降级状态）。文本可验证、体积小、可复现结论，是证据链核心。
- 状态：**明确核心证据**，建议保留；是否纳入 Git 见 §6 归档建议。

**② 可复现脚本（13 个，68.1 KB）**
- 根目录：`generate_variants.py`（变体生成器）、`capture.mjs`、`analyze.py`、`diagnose.mjs`、`diagnose_menu.mjs`、`corner_math.py`
- `phase11/`：`capture.mjs`、`analyze.py`、`corner_verify.py`、`benchmark.mjs`、`timing.mjs`、`fallback.mjs`、`theme_diag.mjs`
- 判断依据：脚本是重新产生 ①② 证据的唯一手段，含几何自检逻辑（生成器扫描几何声明改动数=0）。均为纯文本、体积小。
- 状态：**明确可复现脚本**，建议保留并随证据归档（否则 JSON 无法复现）。

**③ 关键截图（35 个，7.93 MB）**
- `screenshots/diagnostic/`（10 个）：`A/B1/B2/E-stripes.png`、`A/B3-menu-stripes.png`、`corner-left/right.png`、`nav-refraction-diagnostic.png`、`menu-refraction-diagnostic.png`
- `phase11/screenshots/`：`compare-*.png`×4（桌面/移动 × 浅/深并排对照）、`diag-*.png`（四角 6× 放大、菜单四角、回顶/主题按钮、导航左右圆角）
- 根目录 3 张综合对照：`menu-mobile-light-ACE.png`、`menu-mobile-dark-ACE.png`、`nav-material-CD-detail.png`
- 判断依据：这些是报告直接引用、用于人工目检的证据图（B1 角部楔形接缝消失、C 透明度改善、几何外观不变）。均被报告明确引用且经人工查看确认。
- 状态：**明确关键截图**，建议保留；纳入 Git 可选（7.93 MB 可接受，但非必需）。

**④ 中间产物（78 个，37.48 MB）**
- 源码快照 30 个（1.18 MB）：`base/`（3）、`variants/{A,B1,B2,B3,C,D,E}/`（21）、`phase11/before/`（3）、`phase11/after/`（3）——用途是一次性 A/B 渲染与前后对照，结论已固化在 JSON 与报告中。
- 原始全屏截图 48 个（36.33 MB）：`screenshots/[A-E]-*.png`（28）、`screenshots/ab-*.png`（12）、`phase11/screenshots/before-*/after-*.png`（8）——实验原始输出，关键结论已由 ③ 的对照图覆盖。
- 判断依据：文件用途可从生成脚本与报告流程明确推断（快照是 `git show main` 与变体生成的副本，全屏截图是 `capture.mjs` 批量产出）。**可判断**，非"待确认"。
- 状态：**明确中间产物**，无长期价值；**不纳入 Git**（本阶段不删除，仅标注）。

**⑤ 运行缓存（2,327 个，149.3 MB）**
- `edge-profile/`（773 文件/57M）、`edge-profile-diag/`（280/14M）、`edge-profile-menu/`（280/14M）、`phase11/edge-profile/`（742/57M）、`phase11/edge-profile-fallback/`（252/13M）
- 判断依据：均为 CDP/Edge headless 运行时的浏览器 profile（Default/Cache/Code Cache/Crashpad 等标准结构），非人工产物。
- 状态：**明确运行缓存**；**禁止纳入 Git**（应通过 `.gitignore` 排除，但改 `.gitignore` 需单独批准，本阶段不做）。

### 4.3 待确认文件

**无**。本目录所有文件均可依据生成脚本、报告引用与目录结构明确归类，没有无法判断用途的文件。

---

## 5. 三个提交单元的精确清单

> 以下均为**计划**，本阶段未执行任何 Git 写操作。三个单元互不依赖，可独立提交、独立回滚。

### Commit A — B1 算法修复

| 项 | 内容 |
|---|---|
| 精确文件 | `main.js`（仅此 1 个文件） |
| 修改范围 | 单一 hunk，当前工作树 `main.js:376-390`（`buildSdfMap()` 内 `if (corner)` 分支）：删除 `abs(px)>abs(py)` 硬切换与旧注释，新增 `qx²/qy²` 连续权重 + 4 行注释。**净变化 9 行删除 / 8 行新增**（`git diff` 显示 main.js 共 10 删除/9 新增，全部在此 hunk） |
| 依赖 | 无外部依赖；不依赖 Commit B/C。逻辑自洽（常量 `denom` 用 `|| 1e-6` 防除零） |
| 提交顺序 | 建议**第 1 个**提交（纯算法修复，风险最低、可独立验证） |
| 独立回滚 | ✅ 可以。`git revert` 该提交即回到 `abs(px)>abs(py)` 旧行为，不影响 CSS/契约 |
| 风险 | 低。已验证：node --check 通过、几何 972 断言 0 差异、四角跳变下降、filter 数 4、监听器计数不变、Firefox UA 降级一致。**残余风险**：真实背景像素差≈0（效果低对比背景下不可见）、弧/直边残留 <6°、Safari/iOS 真机 BLOCKED、headless 性能数据不代表真机 |

### Commit B — 既有 CSS 改动（A/B/C 三项）

| 项 | 内容 |
|---|---|
| 精确文件 | `style.css`（仅此 1 个文件） |
| 修改范围 | 3 处：`style.css:438-441`（A 主题按钮内容驱动尺寸）、`:542-550`（B section-muted 暖灰背景）、`:808-812`（C coarse 档 `min-height:44px`）。净变化 5 行删除 / 12 行新增 |
| 依赖 | 无。不依赖 Commit A/C。A 与 C 存在**语义关联**（A 取消固定宽度后按钮高度约 40px，C 在 coarse 档补足 44px 触控达标）——但同文件内，不构成跨提交依赖 |
| 提交顺序 | 建议**第 2 个**（或第 1 个，与 A 顺序可互换）。注意：若先提交 B，几何基线即变为含 A/C 的版本，后续任何几何验证须以此为准 |
| 独立回滚 | ✅ 可以。整文件 revert 回到 origin/main 的 style.css，不影响 main.js 算法。但**A 与 C 语义相关**：若只回退 A 而保留 C，主题按钮将恢复通栏形态但保留 44px 触控高度（需重新评估视觉）；若只回退 C，coarse 档触控可能回落到 40px（违反契约 §10-4） |
| 风险 | 中。A/C **涉及几何**（按钮宽度/内距/触控高度），B 可能影响玻璃背景采样色温（推测，未做 A/B）。历史裁决依据（内联注释 + memory/2026-11-30.md 记录）存在，但原始报告 `HOME_VISUAL_FIX_REPORT.md` 与验证脚本已不在工作区，只能转述（Phase 1.2 已标注）。**提交后必须以含 A/B/C 的工作树为新几何基线** |

### Commit C — 设计契约与项目文档

| 项 | 内容 |
|---|---|
| 精确文件 | 契约 3 个：`design/PROJECT_DESIGN_CONTRACT_v2.1.md`、`design/CONTRACT_V2.1_DECISION_RECORD.md`、`design/CONTRACT_V2.1_FINAL_PENDING.md`；报告 4 个：`LIQUID_GLASS_PHASE0_AUDIT.md`、`LIQUID_GLASS_PHASE1_MATERIAL_PROPOSAL.md`、`LIQUID_GLASS_PHASE1_1_B1_IMPLEMENTATION_REPORT.md`、`LIQUID_GLASS_PHASE1_2_FINAL_AUDIT.md`；以及本报告 `LIQUID_GLASS_PHASE1_3_RELEASE_PREPARATION.md`（可选纳入） |
| 修改范围 | 全部为新增文件（未跟踪），无既有文件改动。契约 3 个合计 493 行；报告 4 个合计约 83 KB |
| 依赖 | 报告内容引用 A（B1 hunk）与 B（CSS 三项）的实施结果作为事实记录，但**不依赖它们的代码存在即可提交**（文档描述历史过程）。契约与源码锚点一致，无内容冲突 |
| 提交顺序 | 建议**第 3 个**（A、B 代码落地后，文档描述的状态与仓库一致）。亦可独立先行提交（纯文档，零运行时风险） |
| 独立回滚 | ✅ 可以。纯新增文件，revert 即删除这些文件，不影响运行时代码 |
| 风险 | 低（文档层）。注意：契约 §11 含两个如实记录的未满足项（导航六项 title 唯一提示、`.project-tag` 无样式），提交契约**不等于**宣称这些已实现——须保持 BLOCKED/未满足标注语义，不得在提交说明中表述为"已完成全部契约要求" |

**提交顺序建议总结**：A → B → C（代码先行，文档随后；三个单元技术互不依赖，顺序主要为叙述与基线清晰，非强制）。

---

## 6. 研究证据归档建议

**核心问题**：`PHASE1_MATERIAL_LAB/` 是否应整体提交？结论——**不应整体提交**。理由：⑤ 运行缓存 149.3 MB + ④ 中间产物 37.48 MB 占目录总容量的约 69%，对仓库无长期价值；整体纳入会显著膨胀仓库。

**建议方案：建立独立的研究归档提交（Commit D，可选）**，仅纳入：
- ② 可复现脚本（13 个 / 68.1 KB）
- ① 核心证据 JSON（12 个 / 435.5 KB）
- ③ 关键截图（35 个 / 7.93 MB）
- 合计约 **60 个文件 / 8.4 MB**

排除：④ 中间产物（78 个 / 37.48 MB）、⑤ 运行缓存（2,327 个 / 149.3 MB）。

**两种归档位置建议**：
1. **仓库内归档**：新建 `research/liquid-glass-phase1/` 目录放入上述 60 个文件——但**创建目录并移动文件属文件操作，需单独批准**，本阶段不做；若采用，需在 Commit D 前先获批准。
2. **仓库外归档**：将这 60 个文件打包压缩保存在工作区外（不进 Git），仓库只保留报告中的结论与截图索引——适合不想膨胀仓库的情况。

**关键提醒**：
- 无论采用哪种方案，**⑤ 运行缓存必须排除**；建议后续单独批准一条 `.gitignore` 规则（如 `PHASE1_MATERIAL_LAB/**/edge-profile*/`）防止误提交，但本阶段不改 `.gitignore`。
- **不得为了让工作树变干净而删除任何未跟踪文件**——这是本阶段的硬性边界。
- 若不建立 Commit D，则 ①②③ 全部留在未跟踪状态，报告的证据引用仍指向这些本地文件（可复核，但不随仓库分发）——这是可接受的保守选择。

---

## 7. 发布前检查结果

| 检查项 | 结果 | 证据 |
|---|---|---|
| 当前分支与远端同步 | ✅ 同步（ahead 0 / behind 0 vs `@{u}`；与 origin/main 同一 commit） | `git rev-list --left-right --count` |
| 工作树未报告差异 | ✅ 无。仅 `M main.js`、`M style.css` + 5 项未跟踪，与 Phase 1.2 报告一致 | `git status --short`、§1 |
| `git diff --check` | ✅ 通过（exit 0） | 命令输出 |
| `node --check main.js` | ✅ 通过（exit 0） | 命令输出 |
| 明显源码错误扫描 | ✅ 无 `console.error`/TODO/FIXME/debugger 等残留 | grep 扫描为空 |
| 行尾一致性 | ✅ main.js/style.css/index.html 均全 CRLF（无混用） | Python 字节统计 |
| 源码锚点完整性 | ✅ `defs#sdf-defs`、4 个 filter ID、主题键、脚本引用均在 | grep 检查 |
| 线上 vs origin/main | ✅ **逐字节一致**（index.html/style.css/main.js 三者全部一致） | curl 下载 + cmp（见下） |
| 线上 vs 本地工作树 | ⚠️ **不一致**（预期）：线上=已提交基线，工作树含 B1 + CSS A/B/C 未提交改动 | cmp 检查 |
| 真机 Safari/iOS | ⛔ **BLOCKED**（未验证，不虚报） | Phase 1.2 报告 §证据可信度 |
| 真机 Firefox / 真机 GPU 性能 | ⛔ **BLOCKED**（本阶段仅 UA 模拟/headless 数据） | Phase 1.2 报告 |

**线上一致性说明**：本阶段通过 `curl` 从 `https://wenjaper.github.io/{index.html,style.css,main.js}` 下载线上文件（三份均成功，字节数 14920/51266/53998），与 `git show origin/main:{...}` 逐字节比较全部一致。**因此线上一致性可验证，非 BLOCKED**。当前线上运行的是已提交的旧基线（不含 B1 与 CSS 三项改动），这与"改动尚未提交/部署"的状态一致。

---

## 8. 未解决问题

1. **CSS B 的背景采样影响未做 A/B**：section-muted 暖灰可能改变玻璃背景采样色温，Phase 1 实验未覆盖此变量，影响为推测。
2. **历史裁决原始证据缺失**：CSS A/B/C 的原始修复报告 `HOME_VISUAL_FIX_REPORT.md` 与验证脚本已不在工作区，仅存内联注释与 memory 记录，只能转述（Phase 1.2 已标注）。
3. **契约两个未满足项**：导航六项 title 唯一提示、`.project-tag` 无样式——契约 §11 如实记录为"批次①整改"，本阶段未处理，不属于本次提交范围。
4. **真机验证缺口**：Safari/iOS 六项 BLOCKED、真机 Firefox、真机 GPU 性能均未验证；B1 的视觉效果在低对比真实背景上几乎不可见。
5. **实验目录处置未定**：④ 中间产物与 ⑤ 缓存是否删除/忽略、①②③ 是否建立 Commit D 归档，均待人工裁决（本阶段未做任何执行）。
6. **`.gitignore` 未更新**：5 个 edge-profile 目录无忽略规则，存在未来误提交风险；改 `.gitignore` 需单独批准。
7. **报告归档位置未定**：Phase 0/1 报告是否移入 `docs/` 子目录待定（本方案建议保持根目录）。

---

## 9. 推荐执行顺序

> 以下为**建议流程**，本阶段一律不执行；每一步都需人工批准后再进行。

1. **批准 Commit A**（B1 单 hunk）：`git add main.js` → `git commit`。提交后算法基线 = B1。风险最低，可先落地。
2. **批准 Commit B**（CSS A/B/C）：`git add style.css` → `git commit`。提交后**几何基线更新为含 A/B/C 的版本**；若后续再验证几何，须以新基线为准，不得沿用 972/0 的旧结论。
3. **批准 Commit C**（契约 + 4~5 份报告）：`git add design/ LIQUID_GLASS_PHASE0_AUDIT.md LIQUID_GLASS_PHASE1_MATERIAL_PROPOSAL.md LIQUID_GLASS_PHASE1_1_B1_IMPLEMENTATION_REPORT.md LIQUID_GLASS_PHASE1_2_FINAL_AUDIT.md [本报告]` → `git commit`。全程保持契约 BLOCKED 项标注语义。
4. **（可选）批准 Commit D**（研究归档）：先批准归档位置（仓库内 `research/` 或仓库外压缩包），仅纳入 §6 的 60 个文件（8.4 MB），排除中间产物与缓存。
5. **（可选）单独批准 `.gitignore` 更新**：加入 `edge-profile*` 忽略规则，防止误提交运行缓存。
6. **push 与部署**：全部本地提交经审阅后，再由人工决定 `git push` 与线上发布；发布后重新验证线上 vs 本地一致性，并在真实设备（尤其 Safari/iOS）补做验收。
7. **几何/视觉复验**：任一 CSS 改动回退或改写后，必须重跑几何指纹（Phase 1.1 的 `phase11/capture.mjs` + `analyze.py`），确认 0 差异后方可声称几何未变。

---

### 阶段结论

本阶段完成提交边界整理与发布准备，**未执行任何 Git 写操作或文件变更**（唯一新增为本报告）。三个提交单元 A/B/C 边界清晰、互不依赖、可独立回滚；研究证据建议不外整体提交，而是选择性归档（约 8.4 MB）。发布前只读检查全部通过，线上与 origin/main 逐字节一致；Safari/iOS 真机仍为 BLOCKED。

**本阶段停止，等待人工审阅、逐项批准提交单元与归档方案，不自动进入提交、push 或部署。**
