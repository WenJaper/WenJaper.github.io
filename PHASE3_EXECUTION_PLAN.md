# Phase 3 执行计划（v2 修订版，含补充审计）

日期：v1 = 2026-11-28 15:58 ｜ v2 = 2026-11-28 16:01 ｜ **v3 修订 = 2026-11-28 16:23**
性质：只读补充审计 + 方案细化，未修改正式网站与 prototype/，未执行任何 git 写操作
前置：`PHASE3_PRE_MIGRATION_AUDIT.md`（已审阅，原则通过）＋ 两轮补充指令（本轮为执行计划修订指令）
已确认方向：B 平衡玻璃 ／ 两层视觉体系 ／ 导航栏唯一折射件 ／ 移动端关折射降 blur ／ 内容卡恢复实色 ／ 不整体搬运实验室

---

## 〇、修订内容清单

### 〇.1 v1 → v2（上轮）

| # | 修订项 | v1 状态 | v2 修正 |
| --- | --- | --- | --- |
| R1 | 批次 1 玻璃挂载数量 | 写"摘除 8 处"，但所列对象 stats 1 + skill li 6 + project-card 2 + contact-card 1 = **10**，且 keep 列表含不存在的"移动菜单" | 按代码逐行重核（§二）：**总挂载 14 = 静态 13 + 动态模板 1；保留 4、摘除 10**。移动菜单 `.nav-links`（index.html L70）经 grep 证实**无 glassy 类**，v1 的"保留 5 含移动菜单"系笔误 |
| R2 | 备份方案 B 的 patch 基准 | `git diff > patch` 只含未暂存改动，未覆盖暂存区 | 改为 **`git diff HEAD --binary > phase3-base.patch`**（以 HEAD 为基准，暂存 + 未暂存一并纳入，`--binary` 覆盖二进制差异）；新增备份前四项状态检查与记录要求（§四 B0）；恢复演练增加反向校验与哈希比对（§四 B4）；新增 CRLF 注意事项 |
| R3 | 归档范围 | 写"8 份报告文档" | 按 `git status --short` 实数更正为 **10 份未跟踪 md 文档**（含 PHASE3_EXECUTION_PLAN.md 与 PHASE3_PRE_MIGRATION_AUDIT.md）；manifest 要求逐文件记录相对路径 + 大小 + SHA-256，归档前后逐项核验；**prototype 数量不得沿用旧数字 88**，批 0 执行时强制重扫 |
| R4 | 批次 2 SDF 验收 | 验收条目笼统（"滚动/缩放/背景/像素对照"一句带过） | 新增 8 项可观察、可复现的验收标准（§五 批 2），含三状态区域完整性、ON/OFF 与"纯 blur 克隆"双重对照、Edge/Firefox 真浏览器、ResizeObserver 资源与重复初始化检查、参数与性能记录、最小实现边界 |
| R5 | 行号引用 | feTurbulence 滤镜写 "index.html L9–18" | 更正为 **L16–22**（`.svg-defs` L16、`#liquid-refraction` L18、`feTurbulence` L19、`feDisplacementMap` L21；该滤镜 region 为 `-20%/-20%/140%/140%`，但 feTurbulence 噪声充满整个 region，整面位移的性质不变，删除依据不变） |

### 〇.2 v2 → v3（本轮，2026-11-28 16:23）

| # | 修订项 | v2 状态 | v3 修正 |
| --- | --- | --- | --- |
| R6 | 文档数量统一 | B2 表 Phase 1 计数列误写"3"（实列 4 个文件）、合计行误写"12 份" | Phase 1 = **4**、总数 = **10**，全文统一（含 B3 注释）；归档总范围口径统一为：**10 份 Markdown 文档 + prototype/ 执行时扫描到的全部文件** |
| R7 | S2/S3 视觉差异验证 | 以"文件大小差异"为辅助判据；S3 为两态对照 | **删除文件大小判据**；统一为固定视口/滚动/背景/动画条件下的**截图像素比对**（非零差异像素数、差异区域占比、Difference Image、边缘与四角分区检查）；S3 改为**三态对照**（SDF ON / 普通 blur-only / 折射 OFF），以像素差异本身证明折射真实改变背景图形，声明存在不算证据 |
| R8 | CSS 双层降级显式化 | 仅一句"双声明防护"概述 | 批 2 写入**基础规则 + 增强覆盖类**的完整 CSS 示例（设计意图）与四条验收重点：增强声明失效时 blur-only 必须仍生效、Firefox 基础玻璃不丢失、必须查 computed style + 真实画面（禁止只看源码）、不得出现增强覆盖导致整条玻璃消失 |
| R9 | B4 恢复演练强化 | 三步演练，工作目录描述笼统 | 五步全过制：全程**独立临时目录**（正式项目内不解压/不应用）；步骤 0 **基线与指定 HEAD 逐字节预校验**；应用后逐文件 SHA-256 比对；反向校验后**二次确认回到基线**；zip 在临时目录解包；文件清单 NUL 分隔处理特殊文件名（不依赖 awk 空白切分） |
| R10 | S6 目标化 | 强制"滤镜注册表 Map size === 1"等内部结构 | 改为**行为目标验收**：单滤镜实例、连续缩放不重复注册、无重复 DOM 节点、Observer 生命周期明确、SDF 重建耗时可记录；内部数据结构不限，允许按最小实现自选 |

执行边界（v2/v3 一致）：每批独立实施、独立验收、验收后停止等待确认；不执行任何 git 写操作（add/commit/reset/stash/checkout/clean/push）；不删除、移动、覆盖任何现有文件；不开始批次 0。

---

## 一、A 类改动处置原则（逐项清单）

原则：**不丢弃、不原样继承**。以 A 类工作区为起点，结构与能力层保留，已被 Phase 1/2/2.5 证伪的实现层替换。

### 1.1 保留（迁移中不动）

| 项 | 位置 | 理由 |
| --- | --- | --- |
| 页面结构、全部文案、友站入口、skip-link | index.html | 与玻璃实现无关 |
| GitHub API 加载、escapeHtml/getJson、兜底卡 | main.js | 数据层，Phase 1 审查通过 |
| 导航交互（菜单开合/Escape/外点关闭）、reveal、to-top 机制 | main.js | 交互骨架可用；reveal 的采样冲突在批 3 单独修 |
| `.bg-scene` 背景层概念（光斑+电路纹理） | index.html/style.css | 是折射的观察对象，瘦身后保留（批 1） |
| 三层降级骨架：`CSS.supports` 判 no-glass、UA 判 Chromium 加 `.svg-refraction`、`.no-glass` 实色回退 | main.js / style.css | 机制正确（Phase 1 ADR 判定），实现细节批 1/2 替换 |
| 响应式断点结构 980/768/600、`prefers-reduced-motion` 框架 | style.css | 结构保留，参数批 1/3 修正 |
| `--radius` 等基线 token、布局体系 | style.css | 与玻璃无关 |

### 1.2 修改（参数或实现替换）

| 项 | A 类现状 | 改为 | 批次 |
| --- | --- | --- | --- |
| `.glassy` 材质参数 | tint 0.3 / blur 28 / sat 2 + 三层 inset 白光 0.95/0.28/0.14 | 2.5 B 方案终值：tint 0.24 / blur 16 / sat 1.6 + 顶部受光渐变 + ±34° 环境反射弧 + 底部遮蔽 | 1 |
| `.site-header` | tint 0.45、无收缩 | 导航专用 B 材质（形态参数待你确认后定） | 1 |
| 折射实现 | `blur(16px) saturate(2.1) url(#liquid-refraction)` 单声明 + feTurbulence 整面噪声 | 双声明防护（blur 先行、url 独立覆盖类）+ 运行时 SDF 位移图（region 外扩 48px、smoothstep 向内压缩） | 2 |
| 768px 降档 | blur 16px | blur 12px + 移动端折射关闭 | 1/3 |
| glassy 挂载 | **14 处**（index.html 静态 13 + main.js 动态模板 1）全覆盖 | **保留 4**（header / btn-ghost / status-card / to-top），**摘除 10**（stats 1、skill li ×6、project-card ×2〔静态 L179 + 动态模板 main.js L146〕、contact-card 1），详见 §二 | 1 |
| `.bg-scene` 规模 | 4 光斑 + 0.18 纹理 + hue-rotate | 3 光斑（降透明）+ 电路纹理降透明、无 hue-rotate | 1 |

### 1.3 删除（反模式清除）

| 项 | 位置 | 依据 |
| --- | --- | --- |
| `#liquid-refraction` feTurbulence 滤镜 defs + `.svg-defs` 样式 | **index.html L16–22**（v2 更正行号） | P0-4 整面噪声位移"拉丝"反模式（2.5 证伪） |
| `glass-sheen` 扫光（`.glassy::before` + @keyframes） | **style.css L97–99** | P0-1 background-position 每帧重绘 ×14（挂载处） |
| `bg-hue` 全屏 hue-rotate + @keyframes | **style.css L66–68** | P0-2 整层每帧重新光栅化 |
| 三层 inset 白光 box-shadow | style.css `.glassy` 主体 | P0-5 "白色描边感"（2.5 验收否决） |
| `.bg-blob-d` 第四光斑 | index.html / style.css | 背景减负（`blob-pulse` L78 的 opacity 呼吸为合成器动画，保留；`float` L212 头像浮动同理保留） |

批 1 删除 feTurbulence 后至批 2 完成前，全站为 blur-only 玻璃——这是有意的中间态，不视为回退。

---

## 二、迁移前 glassy 选择器清单（v2 新增，逐行核对结果）

核对方法：`grep -n "glassy" index.html`（13 处命中）+ `grep -n "glassy" main.js`（1 处命中，位于模板字符串）。以下行号为 2026-11-28 16:01 工作区实测。

### 2.1 保留玻璃（4 处，全部为控制/导航层）

| # | 选择器 | 位置 | 层级归属 |
| --- | --- | --- | --- |
| K1 | `header.site-header.glassy#top` | index.html **L64** | 导航层（批 2 唯一折射件） |
| K2 | `a.btn.btn-ghost.glassy`（hero CTA「联系我」） | index.html **L94** | 交互控制层 |
| K3 | `div.status-card.glassy`（hero 状态徽标） | index.html **L112** | 控制层 |
| K4 | `button.to-top.glassy#to-top` | index.html **L213** | 交互控制层 |

### 2.2 摘除玻璃（10 处 = 9 静态 + 1 动态，全部为内容层）

| # | 选择器 | 位置 | 备注 |
| --- | --- | --- | --- |
| D1 | `dl#stats.stats.glassy.reveal`（统计条） | index.html **L120** | 摘 glassy，**保留 `reveal`** |
| D2–D7 | `ul.skills-list > li.glassy`（技能条目 ×6：HTML/CSS、JavaScript、Git/GitHub、UI/UX、Python、持续学习） | index.html **L159 / L160 / L161 / L162 / L163 / L164** | 逐 `<li>` 摘除 |
| D8 | `article.project-card.glassy`（静态兜底卡） | index.html **L179** | 项目区静态模板 |
| D9 | `div.container.contact-card.glassy.reveal`（联系卡） | index.html **L191** | 摘 glassy，**保留 `reveal`** |
| D10 | `article.project-card.glassy`（**动态模板字符串**） | **main.js L146**，经 L158 `$('#project-grid').innerHTML = cards` 注入 | GitHub API 成功路径生成的项目卡 |

### 2.3 动态模板位置与注入路径（main.js）

- **模板位置**：L146 —— `return \`<article class="project-card glassy">\`...`（模板字符串内）
- **注入位置**：L158 —— `$('#project-grid').innerHTML = cards`
- **注入路径**：`loadRepos()` → GitHub API 成功 → map 拼接 cards → 一次性 innerHTML 覆盖；失败路径 catch 后保留 index.html 中的静态兜底卡（D8）
- main.js 中 **无其他 glassy 注入路径**（`classList.add('glassy')` 不存在，grep 全文仅 L146/L158 两处相关命中）

### 2.4 数量相互核对

| 口径 | 计算 | 结果 |
| --- | --- | --- |
| index.html 静态挂载 | K1–K4（4）+ D1–D9（9） | **13** ✓（grep 命中 13） |
| main.js 动态挂载 | D10 | **1** ✓（grep 命中 1） |
| 总挂载 | 13 + 1 | **14** |
| 保留 | K1–K4 | **4** |
| 摘除 | D1–D10 | **10** ✓（与审阅意见核算一致：stats 1 + skill li 6 + project-card 2 + contact-card 1） |
| 核对恒等式 | 保留 4 + 摘除 10 = 总挂载 14 = 静态 13 + 动态 1 | ✓ 全部吻合 |

### 2.5 明确不含 glassy 的相关元素（防止误改）

| 元素 | 位置 | 说明 |
| --- | --- | --- |
| `ul.nav-links#nav-links`（桌面+移动菜单） | index.html L70 | **无 glassy**；移动端样式为 style.css L335–348 的普通下拉样式。v1 keep 列表中的"移动菜单"为笔误，已从保留清单移除 |
| `.nav-links a` / `.nav-cta` | style.css L147–154 | 纯色链接与实色 CTA 按钮，非玻璃 |
| `blob-pulse`（L78）/ `float`（L212）动画 | style.css | 合成器动画（opacity/transform），保留，不在批 1 删除清单 |

批 1 验收新增硬性核查：迁移后 `grep -c glassy index.html` **必须 = 4**（K1–K4）、`grep -c glassy main.js` **必须 = 0**。

---

## 三、prototype/ 文件清单与计数（⚠️ 数字为时点统计，批 0 必须重扫）

> **v2 警示**：以下 88 为 2026-11-28 16:00 时点的递归清点结果（`find prototype -type f | wc -l`）。**批 0 执行时必须重新扫描并记录当日实数**，manifest 以重扫结果为准，不得沿用本节数字。

复算：根目录 4 + screenshots 79 + recordings 5 = 88 ✓

### 3.1 根目录（4）

`liquid-glass-lab.html`（21KB）、`lab.css`（38KB）、`lab.js`（35KB）——Phase 2 创建、2.5/2.6 修改；`diag25-region.html`（2KB）——2.5 诊断页。

### 3.2 screenshots（79）

| 组 | 计数 | 复算方式 |
| --- | --- | --- |
| 编号 01–19（Phase 2） | 24 | 19 个编号位，其中 `03-optical-bg-*` 6 张背景变体：19−1+6=24 |
| `diag-*`（Phase 2 诊断） | 4 | on/off + refraction-on/off（后两张已确认废弃，保留不删） |
| `phase25-*`（2.5） | 44 | 编号 01–18 共 30 张 + `phase25-diag-region-*` 4 张 + `phase25-smoke-*` 10 张 |
| `phase26-*`（2.6） | 7 | dark-on/off、dark-on-context、light-on/off、focus-ring、firefox-tab-focus |

完整文件名清单见附录 A（79 行）。

### 3.3 recordings（5）与 SHA-256 核验

| 文件 | SHA-256（前 16 位） | 判定 |
| --- | --- | --- |
| `liquid-glass-lab-demo.webm`（4.1MB） | `5eb0fd0d8640ad3f` | 正式（Phase 2） |
| `phase25-liquid-glass-lab-demo.webm`（15.9MB） | `d416ecfe5726b8d3` | 正式（2.5） |
| `phase26-toggle-demo.webm`（3.7MB） | `23b0cd50e698137f` | 正式（2.6） |
| `page@b29e32ed….webm`（3.7MB） | `23b0cd50e698137f` | **与 phase26-toggle-demo.webm 哈希一致 → 字节级重复** |
| `page@bd15e329….webm`（4.2MB） | `b68daaae9e8e109a` | **哈希独立，非任何正式录屏副本 → 来源待确认**（仅时间戳旁证，不据此定论） |

两文件均未删除、未移动，**随批 0 归档原样保留**（归档是备份不是清理）。

---

## 四、Git 快照方案对比（v2 修订方案 B；本轮均不执行）

> 约束：不得 `git add -A`；当前不授权任何 git 写操作；**不得假设暂存区为空**（2026-11-28 16:01 实测为空，但流程必须按"可能存在暂存改动"设计）。

### 方案 A：git 完整快照（未修订，概述保留）

把当前工作区（含全部未跟踪文件）显式 `git add` 后提交为快照（main 上单 commit 或独立分支 `snapshot/phase3-start`）。

- **优点**：git 原生回滚一步到位；可 diff 可审计；防篡改
- **缺点**：① 约 30MB 证据（79 截图 + 录屏）永久进入公开仓库历史（`WenJaper.github.io` 为公开站点仓库，后续删文件历史仍在，clone 体积永久增大）；② 未验收 A 类代码与过程证据公开暴露；③ 正式迁移 commit 混在证据之后，历史噪音；④ 反悔需 filter-repo 重写历史 + force push
- **恢复方式**：`git reset --hard <snapshot>` 或 `git checkout <snapshot> -- .`

### 方案 B：仓库外备份 + 基于 HEAD 的 patch（v2 修订，推荐）

#### B0 备份前状态检查（新增，四项全记录进 manifest 头部）

```bash
# ① 当前分支与 HEAD commit
git branch --show-current          # 预期 main
git rev-parse HEAD                 # 预期 e8b2fb95c973a7a0ea9c7e39f1db99b6d5feaef2
# ② 工作区状态快照（原样记录，不解读）
git status --short
# ③ 暂存区改动（不得假设为空；当前实测无输出，但必须记录这一事实本身）
git diff --cached --stat
# ④ 未暂存改动
git diff --stat
```

四项输出原样写入 `<备份目录>/MANIFEST.md` 头部的"备份前工作区状态"节。**若 ③ 出现暂存改动，立即停止并报告你确认后再继续**（当前预案按无暂存设计，遇暂存属异常分支）。

#### B1 跟踪文件 patch（v2 修订：以 HEAD 为基准）

```bash
git diff HEAD --binary > <备份目录>/phase3-base.patch
```

- **基准 = HEAD（e8b2fb9）**而非工作区 diff：自动包含**已暂存 + 未暂存**的全部已跟踪文件修改（v1 的 `git diff` 只含未暂存，是本轮修正点 R2）
- `--binary` 覆盖二进制差异（当前 4 个改动文件均为文本，但命令按最坏情况设计）
- patch 内容 = README.md / index.html / main.js / style.css 相对 e8b2fb9 的全部改动（205+/29-）
- **CRLF 注意**：本仓库 4 文件存在 `LF will be replaced by CRLF` 警告；patch 校验与应用必须在**同一仓库 autocrlf 配置**下进行，恢复演练时若遇行尾差异，用 `git apply --whitespace=nowarn` 并记录处置方式，不得静默忽略

#### B2 未跟踪文件归档（v2 修订：范围按实数枚举）

归档对象 = **全部未跟踪文件**，当前实数为 **10 份 md 文档 + prototype/ 全部**：

| 组 | 当前实数 | 清单 |
| --- | --- | --- |
| Phase 1 研究文档 | 4 | LIQUID_GLASS_AUDIT.md、LIQUID_GLASS_DESIGN_SYSTEM.md、LIQUID_GLASS_TECHNICAL_PLAN.md、LIQUID_GLASS_MOTION_SPEC.md |
| Phase 2 报告 | 1 | LIQUID_GLASS_PROTOTYPE_REPORT.md |
| Phase 2.5 报告 | 2 | PHASE25_DIAGNOSIS.md、PHASE25_OPTIMIZATION_REPORT.md |
| Phase 2.6 报告 | 1 | PHASE26_FIX_REPORT.md |
| Phase 3 审计与计划 | 2 | PHASE3_PRE_MIGRATION_AUDIT.md（已确认存在）、PHASE3_EXECUTION_PLAN.md（本轮 v2） |
| prototype/ | **以批 0 重扫为准** | 递归全量：根 4 + screenshots + recordings（含 2 个 page@*.webm 待确认文件，原样归档） |
| **合计** | **10 份 Markdown 文档** + prototype/N | N = 执行时 `find prototype -type f | wc -l` 实测值，**不得沿用 88**。归档总范围统一口径：**10 份 Markdown 文档 + prototype/ 执行时扫描到的全部文件**（4+1+2+1+2=10，与附录 B 互为核对） |

打包：`zip`/`tar` → `<备份目录>/phase3-untracked.zip`。

#### B3 manifest 生成（v2 修订：逐文件三要素）

对归档范围内**每一个文件**记录：相对路径、字节大小、SHA-256。生成方式（bash 示例，批 0 执行时确定）：

```bash
# bash 示例（在仓库根执行；全程 NUL 分隔，正确处理含空格/@/Unicode 的特殊文件名，
# 不依赖 awk 按空白截断路径）
# ① 未跟踪清单（-z NUL 分列，自动遵循 gitignore，与归档范围一致）
git ls-files --others --exclude-standard -z > <备份目录>/untracked.nul
# ② prototype 逐文件 manifest：相对路径 | 字节大小 | SHA-256
find prototype -type f -print0 | while IFS= read -r -d '' p; do
  printf '%s|%s|%s\n' "$p" "$(wc -c < "$p")" "$(sha256sum "$p" | cut -d' ' -f1)"
done > <备份目录>/prototype-manifest.tsv
# ③ 10 份 md 文档同法追加（从 untracked.nul 逐条 NUL 读取，只取 .md）
while IFS= read -r -d '' p; do
  case "$p" in *.md) printf '%s|%s|%s\n' "$p" "$(wc -c < "$p")" "$(sha256sum "$p" | cut -d' ' -f1)";; esac
done < <备份目录>/untracked.nul
```

特殊文件名（`page@*.webm`、含空格或 Unicode 的路径）经 NUL 分隔原样保留；恢复核验时逐条 NUL 匹配比对，禁止以空白字符切分路径。manifest 同时存入 `<备份目录>/` 与 `.workbuddy/snapshot/`（gitignore 内双写）。

#### B4 恢复演练（v3 强化：五步全过才开工批 1，全程隔离临时目录）

> **隔离原则**：所有演练在独立临时目录完成（如 `/tmp/p3-drill-<时间戳>/`，含 patched/reversed/unzip 三个子目录）。**正式工作区全程只读参考——不在正式项目内应用 patch、不解压 zip、不写入任何文件。**

```bash
DRILL=/tmp/p3-drill-<时间戳>; mkdir -p "$DRILL/patched" "$DRILL/reversed" "$DRILL/unzip"

# 步骤⓪ 提取基线并校验与指定 HEAD 逐字节一致（git show 输出原始 blob，不经 eol 转换，规避 CRLF 歧义）
for f in README.md index.html main.js style.css; do
  git -C <仓库> show "e8b2fb9:$f" > "$DRILL/patched/$f"
  # 基线一致性校验：git blob 哈希比对，不一致即终止演练
  [ "$(git hash-object "$DRILL/patched/$f")" = "$(git -C <仓库> rev-parse "e8b2fb9:$f")" ] || { echo "基线校验失败:$f"; exit 1; }
done

# 步骤① patch 应用 + 逐文件 SHA-256 比对
cd "$DRILL/patched"
git apply --check <备份目录>/phase3-base.patch     # 空跑校验
git apply <备份目录>/phase3-base.patch              # 实际应用
# 逐文件 SHA-256：$DRILL/patched 四文件 vs 正式工作区四文件 → 全部一致才继续

# 步骤② 反向校验并二次确认"确实回到基线"
git apply -R <备份目录>/phase3-base.patch            # 实际回退（非仅 --check 空跑）
# 回退后逐文件 SHA-256 == 步骤⓪ 的基线哈希 → 全部一致才通过

# 步骤③ 未跟踪归档在临时目录解包（不在正式项目内解压）
unzip -q <备份目录>/phase3-untracked.zip -d "$DRILL/unzip"
# 文件数 == manifest 记录数；逐文件 SHA-256 与 manifest 比对全等；
# 特殊文件名（page@*.webm 等）以 NUL 分隔清单逐条匹配，不用空白切分
```

五步全过（⓪①②③ + 步骤⓪ 的预校验）→ 演练结果、时间戳与各步哈希摘要写入 manifest → 才开工批 1；任一步失败 → 停止并报告，不进入批 1。

#### 方案 B 优缺点（v2 复核）

- **优点**：① 公开仓库零污染，`e8b2fb9` 基线干净；② 无历史负担；③ 恢复点明确（patch + zip + manifest 三件套）；④ 全程纯文件操作 + 只读 git 命令（`diff`/`archive`/`apply` 均不改仓库状态），**不需要 git 写授权**；⑤ patch 以 HEAD 为基准后，暂存改动也被覆盖（R2 修正）
- **缺点**：① 非 git 原生，恢复需两步手动；② patch 只覆盖已跟踪文件（未跟踪靠 zip）；③ 仓库外备份误删不可恢复（靠双写 + 哈希清单缓解）
- **恢复方式**：① 四文件 = 基线 + `git apply phase3-base.patch`；② 文档与 prototype = zip 解包；③ 校验 = manifest 逐项哈希比对 + `git status` 与备份前快照一致

### 结论

**推荐方案 B（v2 修订版）**。若你更看重一键回滚且接受公开历史负担，可选 A 的独立分支变体。两者不互斥：先 B，批 4 验收后再由你决定是否精选入库做一次 A。

---

## 五、分批实施计划（v2 细化，每批验收后停止等确认）

### 批 0：备份与演练（无 git 写操作）

1. **重扫 prototype 实数**（不沿用 88）：`find prototype -type f | wc -l` + 分组复算，记录当日值
2. 执行 B0 四项状态检查 → B1 patch（HEAD 基准）→ B2 归档 → B3 manifest → B4 五步演练
3. **验收**：三件套（patch/zip/manifest）存在、演练五步全过、manifest 含重扫实数、备份前状态快照归档。未通过不开工批 1。

### 批 1：基础视觉重构

- `:root` 扩充 B 材质 tokens（对齐 2.5 终值）
- `.glassy` 重构：新材质（顶部受光渐变 + 环境反射弧 + 底部遮蔽），blur 16 / tint 0.24 / sat 1.6
- **摘除 10 处玻璃挂载**（§二 D1–D10：9 静态含 main.js L146 动态模板 + 恒等式核对；D1/D9 的 `reveal` 类保留，仅去 glassy）；保留 K1–K4 共 4 处
- 删除：glass-sheen（L97–99）、bg-hue（L66–68）、三层 inset 白光、feTurbulence defs（L16–22）
- `.bg-scene` 瘦身（删 blob-d、降透明）
- **不引入任何新动效**
- 验收：① 六背景对照截图；② Edge FPS ≥55；③ 内容卡实色可读；④ console 零错误；⑤ 持续动画残留清查为零；⑥ **glassy 计数核查：index.html = 4、main.js = 0（§2.6 恒等式）**
- 修改文件：index.html / style.css / main.js

### 批 2：导航折射（v2 强化验收）

**实现范围（最小移植边界）**：
- 仅移植 `buildMapDataURL`（圆角矩形 SDF + smoothstep 向内压缩 + 角部曲率增益）、1 个 filter（feImage + feDisplacementMap）、1 个 ResizeObserver、apply/dispose 两个辅助函数
- **CSS 双层降级（v3 显式化；以下为设计意图示例，最终函数顺序与兼容性必须实测）**

  ```css
  /* 基础规则：提供稳定的 blur-only 玻璃 */
  .site-header {
    backdrop-filter: blur(16px) saturate(1.6);
  }
  /* 增强规则：完整基础效果 + SDF 折射；仅在 Chromium 判定通过后由 JS 挂类 */
  .site-header.svg-refraction {
    backdrop-filter: blur(16px) saturate(1.6) url(#sdf-lens);
  }
  ```

  验收重点：
  1. 增强声明失效（url 被引擎丢弃、滤镜引用失败）时，**基础 blur-only 仍然生效**，玻璃效果不得整条消失；
  2. **Firefox 不丢失基础玻璃效果**（url 类由 JS 判定门控，Firefox 不挂类即停在基础层）；
  3. **不能只看 CSS 源码**——必须检查 computed style（`getComputedStyle().backdropFilter` 实际值）与真实浏览器画面双重验证；
  4. 不得出现增强规则覆盖基础规则、导致整条玻璃效果消失的问题（对应 Phase 1 研究结论：含 url() 的声明在不支持引擎中会整条失效，故增强层必须独立成类、基础层独立成规则）。
- `.site-header`（K1）为全站唯一折射件
- **明确不移植**（实验室 → 正式站禁止整包搬运）：镜面高光指针状态机、磁吸/按压物理、GlassDock、动效编排/Reveal stagger、A/B/C 方案切换器、FLIP pill、下拉菜单——以上任何一项进入正式站都需另行立项

**验收标准（v3 强化，全部可观察、可复现；像素比对工具属仓库外测试台依赖，不进网站、不进 prototype）**：

| # | 项目 | 方法与通过判据 |
| --- | --- | --- |
| S1 | 折射区域完整性（三状态） | ① 页首未滚动；② 滚动至页面中段（header 处于 sticky 位移状态）；③ 窗口缩放 1280→900→1440 后。三状态各截图，判定：header 四边 + 四角材质连续，无"中间矩形处理、圆角边缘断层"现象（判定方法复用 phase25-diag-region 三盒对照口径） |
| S2 | 折射 ON/OFF 视觉差异（像素级比对） | 固定四条件：同一视口尺寸、同一滚动位置、同一背景、同一动画状态（测试时冻结 bg-scene 动画，如注入 `animation-play-state: paused`——属测试台操作，不改网站代码）。折射 ON/OFF 各拍一张后做像素比对（工具：测试台 pixelmatch/pngjs，测试台依赖，不进网站、不进 prototype）。记录：① 非零差异像素数量；② 差异区域占比（diff 像素数 / header 区域总像素）；③ **生成 Difference Image 归档**；④ **单独检查导航边缘与四角区域**（分区统计差异占比）。判据：差异应集中在边缘折射带。**文件大小不作为视觉差异判据**（至多作辅助旁证并明确标注）。OFF 态 header 必须仍为 blur-only 正常渲染（无空白、无失效声明） |
| S3 | 三态对照证明折射真实生效 | 同 S2 固定条件下比对**三态**：① SDF 折射 ON（blur + url）；② 普通 blur-only（仅基础规则）；③ 折射 OFF（开关关闭）。三态两两像素比对（方法同 S2，含 Difference Image 与边缘/四角分区）：**ON ↔ blur-only** 与 **ON ↔ OFF** 必须在边缘带存在稳定、可复现、可量化的像素差异，且差异形貌与位移场预期一致（集中在边缘带、中心趋零）；blur-only ↔ OFF 允许接近一致（同为无折射渲染路径，结果如实记录）。**证明力判据 = 像素差异本身**：滤镜声明存在、computed style 含 url() 都不作为折射生效的证据——必须证明 SDF 位移场确实改变了背景图形，而非仅仅存在一条滤镜声明 |
| S4 | Edge 真浏览器 | msedge channel 跑 S1 三状态 + FPS 采样 ≥55 + console 零错误 |
| S5 | Firefox blur-only 降级 | 真浏览器验证：折射优雅禁用（无 JS 报错）、computed `backdrop-filter` 无 `url()` 残留与失效空声明、header 视觉正常、console 零错误 |
| S6 | 折射实例与资源生命周期检查（目标导向，不限定内部结构） | 行为验收目标：① 页面有且仅有 **1 个**导航折射滤镜实例——DOM 中 `#sdf-lens` filter / feImage / feDisplacementMap 节点数恒定，不随交互增长；② 连续 ≥10 次窗口缩放**不重复注册、不产生重复 DOM 节点**（节点计数前后快照一致）；③ **ResizeObserver 生命周期明确**：创建 → 观察 → 断开路径清晰，header 脱离文档或隐藏时的行为有明确定义，无悬挂 observer；④ **SDF 重建耗时可记录**：单次构建 + 缩放触发重建各记录一次耗时。**内部数据结构不限**——不强求 Map 注册表或任何特定代码形态，允许按最小实现自选数据结构，以上述行为目标为准 |
| S7 | 参数与性能记录 | 记录进验收报告：滤镜 region 实际数值、feImage 尺寸与外扩量、位移 scale 值、每帧 JS 耗时（<2ms 红线）、FPS 均值/最低值 |
| S8 | 六背景 + ON/OFF 矩阵 | 六种背景（含正式站实际 bg-scene）×折射 ON/OFF 截图矩阵，背景图形（网格/圆点类）在 ON 态边缘必须产生可观察形状变化 |

- 修改文件：index.html / style.css / main.js

### 批 3：交互与响应式

- reveal 与 backdrop 采样冲突修复（opacity/transform 移入内层包装，玻璃祖先不再带 opacity 过渡；涉及 K1–K4 中带 reveal 的祖先链）
- 移动端：折射关闭（coarse/窄屏判定）、blur 12px
- 菜单、导航、触控反馈完善
- 导航滚动收缩：**独立可选项，默认不启用**（特性开关或注释保留）
- 验收：390×844 模拟截图、滚动全程无空玻璃、三断点对照、触屏分支验证
- 修改文件：style.css / main.js（index.html 视需要）

### 批 4：完整回归

- Edge / Firefox / Chromium 三浏览器全量回归；**Safari/iPhone 未测试必须明确标记**
- 性能预算核验（视口玻璃 ≤6、折射件 ≤1、每帧 JS <2ms、零 layout thrash）+ console 零错误
- README 更新（含 main.js 描述行同步核对）
- 证据归档与入库方式由你决定
- 修改文件：README.md（+回归中发现的修正）

**每批独立实施、独立验收；每批验收后停止，未经你确认不进入下一批。**

---

## 六、执行限制确认（v3）

- 本轮（v3 修订）：**零代码迁移、零代码修改**——正式网站四文件（README.md / index.html / main.js / style.css）与 prototype/ 全部未动；**零 git 写操作**（仅 status/diff 等只读命令）；零删除/移动/覆盖；唯一改动 = 本文档（v2 → v3 小范围修订，全部变更见 §〇.2 清单 R6–R10）
- 全程边界（批 0–4 均适用）：不执行 `git add / commit / reset / stash / checkout / clean / push`；不删除、移动、覆盖任何现有文件与历史证据；每批独立实施、独立验收，验收后停止等待确认；**不开始批次 0，不提前执行批次 1**

## 附录 A：screenshots 完整文件名（79，2026-11-28 16:00 时点）

```
01-full-page-light.png            02-material-lab.png
03-optical-bg-black.png           03-optical-bg-blobs.png
03-optical-bg-circuit.png         03-optical-bg-gradient.png
03-optical-bg-image.png           03-optical-bg-white.png
04-optical-refraction-off.png     05-optical-fresnel-depth-off.png
06-optical-dark-env.png           07-material-dark-env.png
08-interaction-hover-magnet.png   09-interaction-pressed.png
10-nav-condensed.png              11-nav-dropdown.png
12-nav-flip-mid.png               13-nav-flip-done.png
14-glassdock-hover.png            15-motion-entrance-done.png
16-edge-optical.png               17-firefox-fallback.png
18-mobile-sim-full.png            19-mobile-sim-dock.png
diag-off.png                      diag-on.png
diag-refraction-off.png           diag-refraction-on.png
phase25-01-full-page.png          phase25-02-refract-on.png
phase25-03-refract-off.png        phase25-04-optical-black.png
phase25-04-optical-blobs.png      phase25-04-optical-circuit.png
phase25-04-optical-gradient.png   phase25-04-optical-image.png
phase25-04-optical-white.png      phase25-05-black-mode-a.png
phase25-05-black-mode-b.png       phase25-05-black-mode-c.png
phase25-05-white-mode-a.png       phase25-05-white-mode-b.png
phase25-05-white-mode-c.png       phase25-06-material-light.png
phase25-07-optical-dark.png       phase25-08-material-dark.png
phase25-09-navshape-a.png         phase25-09-navshape-b.png
phase25-09-navshape-c.png         phase25-10-flip-mid.png
phase25-11-flip-done.png          phase25-12-nav-condensed.png
phase25-13-dock-hover.png         phase25-14-motion-done.png
phase25-15-edge.png               phase25-16-firefox.png
phase25-17-mobile-full.png        phase25-18-mobile-dock.png
phase25-diag-region-all.png       phase25-diag-region-b1-css-blur.png
phase25-diag-region-b2-region100.png  phase25-diag-region-b3-region160.png
phase25-smoke-black-mode-a.png    phase25-smoke-black-mode-b.png
phase25-smoke-black-mode-c.png    phase25-smoke-mobile-dock.png
phase25-smoke-navshape-a.png      phase25-smoke-navshape-b.png
phase25-smoke-navshape-c.png      phase25-smoke-optical-circuit.png
phase25-smoke-refract-off.png     phase25-smoke-refract-on.png
phase26-dark-all-off.png          phase26-dark-all-on.png
phase26-dark-on-context.png       phase26-firefox-tab-focus.png
phase26-focus-ring.png            phase26-light-all-off.png
phase26-light-all-on.png
```

计数复算：24 + 4 + 44 + 7 = 79 ✓；总计 4 + 79 + 5 = 88 ✓（⚠️ 时点值，批 0 重扫为准）

## 附录 B：备份前工作区状态快照（2026-11-28 16:01 实测，B0 四项的首次记录）

```
① 分支：main   HEAD：e8b2fb95c973a7a0ea9c7e39f1db99b6d5feaef2
② git status --short：
 M README.md
 M index.html
 M main.js
 M style.css
 ?? LIQUID_GLASS_AUDIT.md          ?? LIQUID_GLASS_DESIGN_SYSTEM.md
 ?? LIQUID_GLASS_MOTION_SPEC.md    ?? LIQUID_GLASS_PROTOTYPE_REPORT.md
 ?? LIQUID_GLASS_TECHNICAL_PLAN.md ?? PHASE25_DIAGNOSIS.md
 ?? PHASE25_OPTIMIZATION_REPORT.md ?? PHASE26_FIX_REPORT.md
 ?? PHASE3_EXECUTION_PLAN.md       ?? PHASE3_PRE_MIGRATION_AUDIT.md
 ?? prototype/
③ git diff --cached --stat：（空——当前无暂存改动；此为实测事实记录，非流程假设）
④ git diff --stat：README.md 2± / index.html +73 / main.js +23 / style.css +136 → 4 files changed, 205 insertions(+), 29 deletions(-)
附注：git 对 4 个已跟踪文件输出 LF→CRLF 转换警告（B1 CRLF 注意事项的依据）
```

未跟踪 md 文档合计 **10 份**（Phase 1 ×4 + Phase 2 ×1 + 2.5 ×2 + 2.6 ×1 + Phase 3 ×2）——v1"8 份报告"由此更正为 10 份。
