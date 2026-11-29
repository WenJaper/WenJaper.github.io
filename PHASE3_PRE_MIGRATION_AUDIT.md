# Phase 3 前置迁移审计报告

日期：2026-11-28 15:45 ｜ 性质：只读审计，未修改任何文件，未执行任何改变工作区状态的 git 操作
基线：`origin/main` = `e8b2fb9`（Add friend site link）

---

## 一、工作区状态记录

### 1.1 `git status --short`（原样记录）

```
 M README.md
 M index.html
 M main.js
 M style.css
?? LIQUID_GLASS_AUDIT.md
?? LIQUID_GLASS_DESIGN_SYSTEM.md
?? LIQUID_GLASS_MOTION_SPEC.md
?? LIQUID_GLASS_PROTOTYPE_REPORT.md
?? LIQUID_GLASS_TECHNICAL_PLAN.md
?? PHASE25_DIAGNOSIS.md
?? PHASE25_OPTIMIZATION_REPORT.md
?? PHASE26_FIX_REPORT.md
?? prototype/
```

### 1.2 `git diff --stat`

```
 README.md  |   2 +-
 index.html |  73 +++++++++++++++++++++++++++------
 main.js    |  23 ++++++++++-
 style.css  | 136 +++++++++++++++++++++++++++++++++++++++++++++++++++++++------
 4 files changed, 205 insertions(+), 29 deletions(-)
```

完整 diff 已存档至 `.workbuddy/phase3-diffs/`（index.html.diff 135 行 / main.js.diff 53 行 / style.css.diff 233 行；`.workbuddy/` 已被 .gitignore 排除，不污染仓库）。

`git diff -- README.md` 全文仅 1 处改动：`main.js` 的功能描述行加上"液态玻璃能力检测"字样。

### 1.3 四份研究文档跟踪状态

`LIQUID_GLASS_AUDIT / DESIGN_SYSTEM / TECHNICAL_PLAN / MOTION_SPEC` 四份均为**未跟踪**（`git ls-files` 为空，`git status` 显示 `??`）。`LIQUID_GLASS_PROTOTYPE_REPORT.md`、`PHASE25_*.md`、`PHASE26_FIX_REPORT.md` 同样未跟踪。

### 1.4 `prototype/` 文件清单与阶段归属

| 类别 | 文件 | 数量 |
| --- | --- | --- |
| 实验室代码 | `liquid-glass-lab.html`(21KB) / `lab.css`(38KB) / `lab.js`(35KB) / `diag25-region.html`(2KB) | 4 |
| Phase 2 截图 | 编号 `01-19`（含 6 张背景变体） | 24 |
| Phase 2 诊断截图 | `diag-on/off.png`（有效）、`diag-refraction-on/off.png`（已确认废弃） | 4 |
| Phase 2.5 截图 | `phase25-*`（含 3 张 region 对照实证） | 44 |
| Phase 2.6 截图 | `phase26-*` | 7 |
| Phase 2 录屏 | `liquid-glass-lab-demo.webm`（20.24s，3.9MB） | 1 |
| Phase 2.5 录屏 | `phase25-liquid-glass-lab-demo.webm`（15MB） | 1 |
| Phase 2.6 录屏 | `phase26-toggle-demo.webm`（3.6MB） | 1 |
| 临时残留 | `page@b29e32ed….webm`、`page@bd15e329….webm`（Playwright 自动命名，3.6/4.0MB） | 2 |

screenshots 合计 79 张 = 24+4+44+7，**无无法归类文件**。`git ls-files prototype/` 为空 → 整个目录未跟踪。`page@*.webm` 两个文件与 `phase26-toggle-demo.webm` 其一字节数完全相同（3,739,039），时间戳（15:33/15:35）与 Phase 2.6 两轮测试运行记录吻合，判定为 Playwright 上下文关闭时落盘的重复副本（见下文 D 类注记，本阶段未清理）。

---

## 二、变更来源分类

> 分类依据：与本项目各阶段工作记录及 git 时间线逐项比对，非仅凭文件名推断。

### A 类：进入 Liquid Glass 项目（七阶段任务书）之前已存在的未提交修改

| 文件 | diff 规模 | 内容核对 |
| --- | --- | --- |
| `index.html` | +73/-24 | 新增 feTurbulence 折射滤镜 defs、`.bg-scene` 固定背景（4 光斑+电路走线 SVG）；9 处元素挂 `glassy` 类 |
| `style.css` | +136/-12 | `.glassy` 材质体系（扫光 sheen、blur 28px、svg-refraction 16px+turbulence、no-glass 回退）、bg-scene 动画、768px 玻璃降档、reduced-motion 追加 |
| `main.js` | +23/-2 | `setupGlassSupport()` 能力检测（no-glass / svg-refraction）；动态项目卡模板加 `glassy` |
| `README.md` | +1/-1 | `main.js` 描述行更新 |

**核对结论**：四文件 diff 内容与七阶段任务书下达前、用户明确指示的两轮预览改动（"视差+液态玻璃"→"撤除视差、玻璃拉满"）逐项吻合——feTurbulence 整面折射、`--glass-bg: 0.3`、blur 28px、sheen 扫光均为该轮实现的特征指纹。这些改动**用户尚未验收、从未提交**，状态与 Phase 1 开始时的"执行前检查"记录（205+/29-）完全一致，此后所有阶段均未触碰。→ 归 A 类。

### B 类：Phase 1 研究阶段新增（未跟踪）

- `LIQUID_GLASS_AUDIT.md`、`LIQUID_GLASS_DESIGN_SYSTEM.md`、`LIQUID_GLASS_TECHNICAL_PLAN.md`、`LIQUID_GLASS_MOTION_SPEC.md`

### C 类：Phase 2 实验室新增（未跟踪）

- `prototype/liquid-glass-lab.html`、`lab.css`、`lab.js` 的**初始版本**（后被 2.5/2.6 修改，现文件内容为混合态，见 D 类）
- `prototype/screenshots/` 编号 01–19 共 24 张、`diag-on/off.png`
- `prototype/recordings/liquid-glass-lab-demo.webm`
- `LIQUID_GLASS_PROTOTYPE_REPORT.md`

### D 类：Phase 2.5 / 2.6 新增或修改

- **2.5 修改**：`lab.js`（SDF 位移场重写、region 外扩、折射向内压缩）、`lab.css`（高光层重做、背景自适应变体、导航三形态、A/B/C 方案）、`liquid-glass-lab.html`（工具栏控件、折射默认值）；**2.5 新增**：`PHASE25_DIAGNOSIS.md`、`PHASE25_OPTIMIZATION_REPORT.md`、`diag25-region.html`、44 张 `phase25-*` 截图、`phase25-*.webm`
- **2.6 修改**：`lab.css`（.switch 段重写 + reduced-motion 追加）、`liquid-glass-lab.html`（6 处 aria-label）；**2.6 新增**：`PHASE26_FIX_REPORT.md`、7 张 `phase26-*` 截图、`phase26-toggle-demo.webm`
- **2.6 副产物（推断归入）**：`page@*.webm` ×2 —— 判定依据为字节数与时间戳双重吻合（见 1.4），无用户或项目指令产生它们的记录；如需绝对严格可改标 E，但两条独立证据链一致，标 D 并注明。

### E 类：来源无法确认

**无。** 全部 13 个 status 条目 + prototype/ 内 92 个文件均已归入 A–D。

---

## 三、正式网站现状分析（只读）

### 3.1 页面结构（`index.html`，当前工作区版本 219 行）

```
SVG defs（#liquid-refraction：feTurbulence 整面噪声位移）
.bg-scene 固定背景层（4 渐变光斑 + 电路走线 SVG + 全屏 hue-rotate 26s）
header.site-header.glassy（sticky；brand + 汉堡 toggle + 链接）
main
 ├ hero：eyebrow / h1 / lead / btn-primary + btn-ghost.glassy / socials + 头像 / status-card.glassy
 ├ stats.glassy.reveal（公开仓库 / 关注者 / 注册年份，GitHub API）
 ├ about：skill-grid 6 项（li.glassy）
 ├ projects：project-grid（兜底卡 .glassy + JS 动态卡 .glassy）
 └ contact：contact-card.glassy.reveal（含友站入口）
footer / to-top.glassy
```

**glassy 挂载统计：静态 13 处 + JS 模板动态 1 处**——导航、幽灵按钮、状态卡、统计条、6 张技能卡、项目卡×2、联系卡、回顶按钮，即**全部内容容器均已玻璃化**。

### 3.2 现有样式要点（`style.css`，383 行）

- `:root`：10 个基线 token（`--primary #4f46e5` / `--surface` / `--line` / `--radius 18px` / `--container 1120px`…）+ 玻璃预览轮新增的 `--glass-bg rgba(255,255,255,.3)`、`--glass-line`
- `.glassy` 体系：`::before` 扫光（`background-position` 220% 动画，9s 循环）→ `@supports` 内 `blur(28px) saturate(2)` + 三层 inset 白光 → `.svg-refraction` 覆盖为 `blur(16px) saturate(2.1) url(#liquid-refraction)` → `.no-glass` 回退 0.92 实色
- 断点：980px（移动菜单，面板自带 blur 18px）、768px（玻璃降档 blur 16px、光斑缩小）、600px；`prefers-reduced-motion` 关闭全部动画
- 无明暗主题机制（仅浅色单环境）

### 3.3 现有交互逻辑（`main.js`，169 行）

`setupNavigation`（移动菜单开合/Escape/外点关闭）→ `setupScrollEffects`（IntersectionObserver reveal、to-top 显隐、年份）→ `setupGlassSupport`（CSS.supports 判 no-glass；UA 正则判 Chromium 加 svg-refraction）→ `loadProfile` / `loadProjects`（GitHub API，失败保留兜底卡）。

### 3.4 已知问题（Phase 1 审查 + 本轮 diff 复核确认，均仍在工作区版本中）

| # | 问题 | 位置 | 等级 |
| --- | --- | --- | --- |
| P0-1 | 扫光用 `background-position` 动画：13+1 处玻璃每帧全量重绘 | `style.css` `glass-sheen` | 性能反模式 |
| P0-2 | `.bg-scene` 全屏 `hue-rotate` 26s 循环：整层每帧重新光栅化 | `bg-hue` | 性能反模式 |
| P0-3 | `blur(28px)` 超出观感收益区间（研究结论 ≤16px） | `.glassy` | 性能 |
| P0-4 | feTurbulence 整面噪声位移 = 社区复盘点名的"拉丝"反模式，非边缘折射 | `#liquid-refraction` 滤镜 | 视觉反模式 |
| P0-5 | 三层 inset 白光堆叠（0.95/0.28/0.14）= 2.5 验收否决的"白色描边感" | `.glassy` box-shadow | 视觉反模式 |
| P1-6 | `.reveal`（opacity 过渡）与 `.glassy` 同元素：祖先 opacity<1 期间玻璃 backdrop 采样失效出现"空玻璃" | stats、contact-card | 隐性 bug |
| P1-7 | 玻璃滥用：13 处挂载全部内容容器，违反 HIG"玻璃只用于导航/控制层" | 全文档 | 架构 |
| P2-8 | 无 `data-` 双声明防护：`blur(16px) … url(#f)` 单条声明在 Safari/Firefox 会整条失效（'假支持'） | `.svg-refraction .glassy` | 兼容 |

### 3.5 适合 / 不适合迁移 Liquid Glass 的部分

**适合（导航与交互控制层，HIG 允许且实验室已验证）**：`site-header` 导航栏（唯一折射件候选）、移动菜单面板、`btn-ghost`、`status-card`、`to-top`。
**不适合（内容层，收回玻璃回归实色卡）**：`stats`、`skill-grid li`、`project-card`（静态+动态）、`contact-card`——这些是正文信息容器，玻璃化损伤可读性且违反视觉层级（2.5 验收结论 + Apple HIG 双重依据）。
**必须清除的反模式**：3.4 表中 P0-1/2/4/5。
**应保留**：`.bg-scene` 作为折射观察对象（瘦身：去 hue-rotate、光斑 4→2-3、电路纹理降透明度）、现有导航/菜单/reveal/to-top 交互逻辑、GitHub 数据加载与兜底、三层降级骨架。

---

## 四、Phase 3 迁移计划（提案，待审阅）

### 4.1 目标视觉方案

以实验室 Phase 2.5 终态为唯一蓝本：**B 平衡玻璃为全局基调 + 内容卡回归标准材质**的两层体系；浅色单环境（正式站不做深色切换，Phase 1 AUDIT 判定维持）；折射仅 Chromium 生效。实验室的调试控件（材质切换、滑杆、开关、FPS 表）**一律不迁移**。

### 4.2 材质选择：B（平衡玻璃）

依据：① 正式站为内容型主页，A 极致透明在纯白/纯黑背景的可读性风险已被 2.5 验收实测暴露（B1/B2 不通过后靠背景自适应才修复，而正式站无该机制）；② C 强光学在实验室仅 3 个折射件已达预算边界，正式站预算（≤2 折射件）只容许 1 个，C 的观感优势无法展开；③ B 在实验室六背景 × 明暗全矩阵通过且 Edge 真浏览器 60fps。玻璃 tokens 采用 2.5 终值：tint 0.24 / blur 16px / sat 1.6 / 顶部受光渐变 + 环境反射弧（±34°）/ 无白描边。

### 4.3 材质分配

| 元素 | 处理 | 材质 |
| --- | --- | --- |
| `site-header` 导航栏 | 玻璃 + SDF 折射（全站唯一折射件） | B |
| 移动菜单面板 | 玻璃（blur-only，不折射） | B 简化 |
| `btn-ghost` / `status-card` / `to-top` | 玻璃（交互小件） | B |
| `stats` / `skill-grid li` / `project-card` / `contact-card` | **摘除 glassy**，回归基线实色卡 + 保留 hover 上浮 | 实色 |
| `.bg-scene` | 瘦身保留（去 hue-rotate；光斑 4→3；电路纹理降透明） | 背景 |

### 4.4 桌面端 / 移动端差异

- 移动端（≤980px）：折射件降为 0（导航也不折射，实验室移动端验证结论）、blur ≤12px、扫光无、hover 光晕替换为 touch 反馈（`:active` 按压）
- `pointer: coarse`：关闭一切指针跟随（正式站现无磁吸/跟随，维持）
- 768px 断点降档参数按 2.5 终值修正（当前 16px → 12px）

### 4.5 兼容与降级（三层链重构）

1. `@supports` blur → B 材质玻璃（Safari/Firefox/Chrome 全可用）
2. Chromium 专属折射 → **双声明防护**：先写 `backdrop-filter: blur(16px) saturate(1.6)`，再单独一条 `.svg-refraction` 覆盖 `url(#sdf-lens)`——Safari/Firefox 对含 `url()` 的声明会静默整条丢弃，故 url 必须独立成层（Phase 1 ADR-4）
3. JS 判定失败的旧引擎 → `.no-glass` 实色（保留现有机制）
4. 折射实现移植实验室方案：运行时 canvas 圆角矩形 SDF 位移图 + region 外扩 48px + smoothstep 向内压缩 + ResizeObserver；`feTurbulence` 滤镜整体废弃

### 4.6 分批迁移顺序、验收标准与回滚

| 批次 | 内容 | 修改文件 | 验收标准 | 回滚方式 |
| --- | --- | --- | --- | --- |
| **批 0** | 快照回滚点（需你授权 git 操作，见 §5 决策点①） | — | 快照 commit 与工作区一致 | 快照本身 |
| **批 1** | tokens 扩充 + `.glassy` 重构（B 参数、清 P0-1/2/3/5）+ 摘除内容卡 glassy（含 JS 模板） | index.html / style.css / main.js | 六背景对照截图；Edge FPS ≥55；无白描边感；内容卡可读性不降 | revert 批 1 commit |
| **批 2** | `.bg-scene` 瘦身 + SDF 折射替换 feTurbulence（P0-4、P2-8） | index.html / style.css / main.js | 折射 ON/OFF 逐像素对照（复用 diag 方法）；Firefox/模拟 Safari 无 url 声明回退正常 | revert 批 2 commit |
| **批 3** | reveal 空玻璃修复（P1-6）+ 导航滚动收缩（MOTION_SPEC §3，可选待确认）+ 移动端降档完善 | style.css / main.js | 滚动中玻璃无采样空洞；768px 截图对照 | revert 批 3 commit |
| **批 4** | 全量回归：Playwright 三浏览器 + 性能预算核验 + README 更新 | README.md | 预算表全绿（视口玻璃 ≤6、折射 ≤2、每帧 JS <2ms）；console 零错误 | revert 批 4 commit |

每批独立 commit；批 0 快照为最终回滚锚点；任何批次验收不通过即停在当批。

---

## 五、风险与待决策点

| # | 风险 / 决策 | 说明 |
| --- | --- | --- |
| ① | **A 类改动处置（需你拍板）** | 迁移以 A 类（玻璃预览版）为增量起点重构，还是先丢弃 A 类回到基线 `e8b2fb9` 再按实验室方案干净迁移？建议前者（结构可复用、diff 可控），但 A 类从未经你验收 |
| ② | **批 0 快照需 git 写操作授权** | 快照 commit 是唯一可靠回滚锚点；无它则只能靠 `.workbuddy/phase3-diffs/` 的文本 diff 手工恢复 |
| ③ | 导航形态 A/B/C 未拍板 | 2.5 提供三套（建议 B 20px 平衡），迁移前需确认 |
| ④ | Safari/iPhone 从未真机验证 | 双声明防护可保功能回退，但观感未经实测；批 4 后建议有条件真机复核 |
| ⑤ | GitHub API 动态卡 | `glassy` 挂在 JS 模板字符串内（main.js L146），摘除时易漏 |
| ⑥ | CRLF 警告 | 仓库行尾转换告警 4 条（本次 diff 全程出现），提交时建议确认 `.gitattributes` 策略 |
| ⑦ | `page@*.webm` ×2 临时残留 | 归 D 类注记，本阶段未清理；批 0 快照时可一并决定是否入库或忽略 |

---

## 六、验收标准（本审计阶段自检）

- [x] 五项 git 只读检查全部执行并记录（§1）
- [x] 变更分类覆盖全部 status 条目，无 E 类遗留；page@ 文件来源判定附双重证据
- [x] 正式站现状基于完整 diff + 当前文件复读，问题清单 8 项均定位到代码
- [x] 迁移计划明确"不搬运清单"：调试控件、C 材质、移动端折射、13 处玻璃中的 8 处
- [x] 本阶段零文件修改、零 git 写操作（全程只读 + 新增本报告与 .workbuddy diff 存档）

**完成后停止，等待审阅。未开始任何迁移实施。**
