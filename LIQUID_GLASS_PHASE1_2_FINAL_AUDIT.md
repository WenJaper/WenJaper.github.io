# WenJaper Liquid Glass — Phase 1.2：B1 最终差异审计与基线裁决准备

日期：2026-12-01　|　性质：**只读独立审计**　|　状态：**待人工审阅**

> 审计边界声明：本阶段未修改任何正式源码、CSS、HTML、契约、prototype、截图或实验数据；未执行 git add/commit/push/merge/rebase；未部署；未清理实验目录；未合并 B2/B3/C/D/E；未调整任何折射参数。**唯一新增文件为本报告。**
>
> 说明：为比对基线，在操作系统临时目录读取了 `git show origin/main:*` 到临时副本（`/tmp/wj12-origin-main.js` 等 3 个）做逐字节/忽略行尾比较；这些文件在项目目录之外，未触碰任何项目文件。若将此类临时副本也视为越界，请在审阅时指出。

---

## 1. Git 状态与文件清单

### 1.1 引用与分支

| 项 | 值 |
|---|---|
| 当前分支 | `fix/liquid-glass-local-repair` |
| HEAD | `b5e8365a93d0f91dcb446098a0a4ec84eb0b5860` |
| main | `b5e8365a93d0f91dcb446098a0a4ec84eb0b5860` |
| origin/main | `b5e8365a93d0f91dcb446098a0a4ec84eb0b5860` |

三者完全一致；无领先/落后提交。

### 1.2 `git status --short`

```
 M main.js
 M style.css
?? LIQUID_GLASS_PHASE0_AUDIT.md
?? LIQUID_GLASS_PHASE1_1_B1_IMPLEMENTATION_REPORT.md
?? LIQUID_GLASS_PHASE1_MATERIAL_PROPOSAL.md
?? PHASE1_MATERIAL_LAB/
?? design/
```

### 1.3 差异摘要

```
$ git diff --stat
 main.js   | 19 +++++++++----------
 style.css | 15 +++++++++++----
 2 files changed, 20 insertions(+), 14 deletions(-)

$ git diff --name-status
M       main.js
M       style.css

$ git diff --check
(无输出，退出码 0：无空白/冲突标记错误)
```

### 1.4 `git diff -- main.js`（完整）

```diff
diff --git a/main.js b/main.js
index d919429..b5843b2 100644
--- a/main.js
+++ b/main.js
@@ -376,16 +376,15 @@ function buildSdfMap(w, h, radius, tier) {
         const ft = Math.pow(t, P.tangentGamma) * P.tangentGain;
         if (ft > 0.001) {
           if (corner) {
-            /* 角部延续平直边的"枝条"规则：按最近顶点轴向选分支方向 ——
-               近左/右顶点（|px|>|py|）→ 竖直分支；近顶/底顶点 → 水平分支。
-               两分量都随位置连续变化，45° 处方向平滑过渡；
-               对圆形边界（回顶按钮）同样成立：顶/底弧水平摊开、左右弧竖直摊开，
-               与平直边从边缘中点向两端发散的行为完全一致。 */
-            if (Math.abs(px) > Math.abs(py)) {
-              uy = clamp(uy + clamp(py / hh, -1, 1) * ft, -1, 1);
-            } else {
-              ux = clamp(ux + clamp(px / hw, -1, 1) * ft, -1, 1);
-            }
+            /* 角部切向权重（Phase 1.1 B1）：用角部局部坐标 qx/qy 的连续权重
+               替代 abs(px)>abs(py) 硬切换，消除弧线/直边交界处的方向跳变。
+               qx 主导（靠近左右顶点）→ 竖直分支；qy 主导（靠近上下顶点）→ 水平分支；
+               45° 两轴各半。仅改切向权重，法向位移与全部折射参数不变。 */
+            const denom = qx * qx + qy * qy || 1e-6;
+            const wVertical = (qx * qx) / denom;
+            const wHorizontal = (qy * qy) / denom;
+            ux = clamp(ux + clamp(px / hw, -1, 1) * ft * wHorizontal, -1, 1);
+            uy = clamp(uy + clamp(py / hh, -1, 1) * ft * wVertical, -1, 1);
           } else if (nx !== 0) {          // 左右边带：切向沿竖直
             uy = clamp(uy + clamp(py / hh, -1, 1) * ft, -1, 1);
           } else {                        // 顶底边带：切向沿水平
```

### 1.5 `git diff -- style.css`（完整）

```diff
diff --git a/style.css b/style.css
index 8ef0ebb..c24a536 100644
--- a/style.css
+++ b/style.css
@@ -438,9 +438,10 @@ body.dark .ripple {
    .theme-control 须保持为 .hero-visual 直接子元素（dock spacer 插入约束）。 */
 .hero-visual { position: relative; display: flex; flex-direction: column; gap: 18px; align-items: stretch; }
 .theme-control { display: flex; }
-/* 主题开关在右列通栏形态（冻结稿 theme-card：label 左 · 开关右），
-   仅调整布局，玻璃材质/JS 全链复用 */
-.hero-visual .theme-toggle { width: 100%; justify-content: space-between; padding: 12px 16px; }
+/* 主题开关：内容驱动尺寸（2026-12-01 用户裁决：按钮保持自身合理比例，
+   废止 Phase 2A 冻结稿 theme-card 通栏形态 width:100%——控件视觉协调不要求等宽）。
+   玻璃材质（.glassy + btn-refraction）与 JS 全链不变；
+   移动/触屏 44 触控达标由 coarse 档 min-height 补足（见 :780 媒体查询区）。 */
 /* now 行（L2 胶囊，冻结稿位置=hero-copy 内 CTA 之前）：真实状态 + 真实日期。
    玻璃走 .glassy.l2（HTML 挂类）；状态点用语义 token --ok（深色对比=遗留①验收点） */
 .now-line {
@@ -541,7 +542,10 @@ body.dark .no-glass .glassy.glassy { background: rgba(24, 27, 36, 0.94); }
 /* ---------- 通用区块 ---------- */
 .section { padding: 100px 0; }
 .section-muted {
-  background: linear-gradient(180deg, rgba(241, 245, 249, 0.55), rgba(241, 245, 249, 0.12));
+  /* 2026-12-01 修复：原 rgba(241,245,249) 为冷灰蓝（slate 系），与暖米白 --bg #faf9f6
+     色温冲突，在 04/联系区形成突兀灰块。改用 --line 同源暖灰（#e5e2db 系），
+     自然融入米白背景体系；深色变体（body.dark .section-muted）层级协调，保持不动。 */
+  background: linear-gradient(180deg, rgba(229, 226, 219, 0.5), rgba(229, 226, 219, 0.08));
 }
 /* Editorial 细线分区（冻结稿 section-rule）：区块间 1px 细线，替代背景交替 */
 .section-rule { border-top: 1px solid var(--line); }
@@ -804,6 +808,9 @@ body.dark .to-top.glassy.glassy { background: rgba(24, 27, 36, 0.52); }
     -webkit-backdrop-filter: blur(6px) saturate(1.5) url(#sdf-lens-totop);
     backdrop-filter: blur(6px) saturate(1.5) url(#sdf-lens-totop);
   }
+  /* 触控目标达标（契约 §10-4）：theme-toggle 内容驱动后高约 40px，
+     移动/触屏档强制 ≥44（2026-12-01 修复；p1-verify E5 断言覆盖） */
+  .theme-toggle { min-height: 44px; }
 }

 @media (max-width: 600px) {
```

`index.html` 相对 `origin/main` **零差异**（`git diff -- index.html` 无输出）。

### 1.6 未跟踪文件与目录

顶层未跟踪共 5 项：

| 项 | 内容 | 数量 |
|---|---|---|
| `LIQUID_GLASS_PHASE0_AUDIT.md` | Phase 0 审计报告 | 1 |
| `LIQUID_GLASS_PHASE1_1_B1_IMPLEMENTATION_REPORT.md` | Phase 1.1 实施报告 | 1 |
| `LIQUID_GLASS_PHASE1_MATERIAL_PROPOSAL.md` | Phase 1 材质方案报告 | 1 |
| `PHASE1_MATERIAL_LAB/` | 独立实验目录 | 3,475 条未跟踪记录（绝大多数为 Edge 浏览器 profile 缓存） |
| `design/` | v2.1 契约三文件 | 3 |

`PHASE1_MATERIAL_LAB/phase11/` 实测：全部文件 2,044 个，其中非浏览器 profile 文件 **54 个**（9 个 JSON、32 张截图、脚本与 `before/after` 三文件快照），目录为 `before/ after/ geometry/ screenshots/` 加 4 个 `edge-profile-*` 运行缓存。内容均为本阶段实验脚本、截图、验证数据和快照，**无正式源码副本被写回项目根目录**。

顶层目录仅有 `index.html`、`style.css`、`main.js` 三个正式源码文件；`git status --short -uall` 中除上述 5 项外**无其他未跟踪条目**，因此不存在实验文件误入正式源码目录的情况。

### 1.7 快照一致性

| 比对 | 结果 |
|---|---|
| `phase11/after/{main.js,style.css,index.html}` vs 当前工作树 | 三者**逐字节一致** |
| `phase11/before/main.js` vs `origin/main` | 忽略 CRLF 后**一致** |
| `phase11/before/index.html` vs `origin/main` | 忽略 CRLF 后**一致** |
| `phase11/before/style.css` vs `origin/main` | 不一致（含 3 处 CSS 改动，见第 3 节） |

---

## 2. B1 实际差异复核

### 2.1 当前 `main.js` vs Phase 1.1 修改前快照

`diff --strip-trailing-cr -u PHASE1_MATERIAL_LAB/phase11/before/main.js main.js` 只输出 **1 个 hunk**（`@@ -376,16 +376,15 @@`），与第 1.4 节 `git diff` 完全一致。行数由 1,134 → 1,133（净减 1 行注释）。

### 2.2 逐项确认

| 检查项 | 证据 | 结论 |
|---|---|---|
| 只有 `buildSdfMap()` 角部切向权重变化 | hunk 位于 `main.js:378-388`；hunk 前 375 行与后 743 行哈希分别相同（`b21f002b…` / `66a1afb1…`） | ✅ |
| 连续权重公式与报告一致 | `denom = qx*qx + qy*qy || 1e-6`；`wVertical = qx²/denom`；`wHorizontal = qy²/denom`；两分量分别乘 `clamp(px/hw)` / `clamp(py/hh)` 后 `clamp(...,-1,1)` | ✅ |
| 法向位移不变 | `ux=-nx*fx; uy=-ny*fy` 及 `cornerGain` 分支未出现在 hunk 中；前端前缀哈希相同 | ✅ |
| `REFRACTION` 参数不变 | 整块 `const REFRACTION = { ... }` 文本哈希 `ff8a57e4…` 前后一致；`strength:14`、`bandRatio:0.30`、`gamma:2.20`、`bulge:0.06`、`margin:48` 计数均 1→1 | ✅ |
| SDF 尺寸 / margin / region 不变 | 前缀含 `buildSdfMap` 尺寸与 `margin` 计算；未变 | ✅ |
| 四个 filter ID 与构造不变 | `createSdfFilter` 整块哈希 `ecd9372e…` 一致；`sdf-lens` 出现 7→7 次；`feDisplacementMap` 12→12 次 | ✅ |
| UA 降级 / 三级降级不变 | `setupHeaderRefraction` 哈希 `1bb7d25b…`、`setupMenuRefraction` `1dbf6713…`、`setupButtonRefraction` `b1a58634…` 全部一致 | ✅ |
| ResizeObserver / matchMedia / rAF 不变 | `new ResizeObserver` 3→3；`matchMedia(` 11→11；`requestAnimationFrame` 11→11；`addEventListener(` 29→29 | ✅ |
| 其他隐蔽逻辑变化 | 单 hunk + 前后缀哈希一致 ⇒ 不存在 | ✅ |

**结论：B1 实施与 Phase 1.1 报告描述完全一致，无超范围改动。**

---

## 3. 三处 CSS 改动归属表

> 三处均为 Phase 1.1 之前既存改动，**不属于 B1**，本阶段未做任何处理。

| 项 | 当前代码（行号） | 相对 `origin/main` 的差异 | 影响 | 是否影响几何冻结基线 | 依据 |
|---|---|---|---|---|---|
| **A** 主题按钮内容驱动尺寸 | `style.css:441-444` 注释；原 `width:100%; justify-content:space-between; padding:12px 16px` 规则已删除 | 删除该声明，按钮回到 `.theme-toggle` 原生内容驱动胶囊（实测 140×46） | **影响几何**（宽/内边距/对齐）；不影响折射算法；按钮背景采样区域随按钮尺寸变化 | **是**。Phase 1.1 几何基线以当前工作树为准，已包含此改动；若回退须重跑几何指纹 | 内联注释「2026-12-01 用户裁决…废止 Phase 2A 冻结稿 theme-card 通栏形态」；`.workbuddy/memory/2026-11-30.md:34` 记录该裁决与 108/108 回归 |
| **B** `.section-muted` 暖灰 | `style.css:548` `linear-gradient(180deg, rgba(229,226,219,.5), rgba(229,226,219,.08))` | 由 `rgba(241,245,249,.55/.12)` 冷灰蓝改为暖灰 | **不改组件几何**；改变区块背景色温，可能轻微改变玻璃背后的采样颜色 | 否（几何基线不受背景色影响）；但视觉对比图应视为「当前工作树」而非 `main` 原背景 | 内联注释「2026-12-01 修复…色温冲突…深色变体保持不动」；`memory/2026-11-30.md:34` 同述 |
| **C** coarse 档 44px 触控高度 | `style.css:813` `.theme-toggle { min-height: 44px; }`，位于 `@media (max-width:900px),(pointer:coarse)` 内 | 新增该声明 | **影响几何**（移动/触屏档高度，40→≥44）；提升触控可达性 | **是**。Phase 1.1 移动几何指纹已包含此改动；回退会改变按钮高度断言 | 内联注释「契约 §10-4…p1-verify E5 断言覆盖」；`memory/2026-11-30.md:34` 记录 E5 通过 |

**历史依据的可核验性限制**：`memory/2026-11-30.md:34` 引用的 `design/HOME_VISUAL_FIX_REPORT.md`、`fix-verify.js`、`p1-verify` 脚本在当前工作区**均不存在**（已检索）。因此当前可依赖的只有内联注释与 memory 日志转述，不能核验当时的完整断言输出。

---

## 4. Phase 1.1 证据可信度清单

数据文件位于 `PHASE1_MATERIAL_LAB/phase11/`。本阶段**未重跑任何会写文件的脚本**，只读取现存文件并重新计算。

| 报告关键数字 | 现存证据 | 复核类别 | 复核结果 |
|---|---|---|---|
| 972 项几何断言、0 差异 | `geometry/geometry_report.json`：`assertions=972`、`total_diff=0`、`pass=true`；4 用例组件数 13/13/14/14，每组件 18 字段 ⇒ 54×18=972 | **可由现存数据直接复核** | ✅ 完全一致 |
| 六类组件四角方向跳变 | `geometry/corner_verify.json`：6 组件、各 4 角；桌面导航 25.4°→4.4°、移动导航 19.4°→3.8°、菜单 27.4°→4.2°、主题 19.9°→3.9°、回顶 27.2°→2.9°、移动圆按钮 25.8°→2.9° | **可由现存数据直接复核** | ✅ 与报告表格逐项一致 |
| 弧线/直边交界最大 5.2° | 同上 JSON：桌面导航交界 `after max=5.2°`（其余 4.2/4.3/4.5/0.5/0.5） | **可由现存数据直接复核** | ✅ 一致；报告未夸大 |
| filter 数量恒为 4 | `geometry/geometry.json` 四用例 `filterCount=4`，ID 恒为 `sdf-lens`、`sdf-lens-theme`、`sdf-lens-totop`、`sdf-lens-menu` | **可由现存数据直接复核** | ✅ 一致 |
| 监听器 29→29、RO 3→3 | 对 `before/main.js` 与 `after/main.js` 静态计数：`addEventListener(` 29→29、`new ResizeObserver` 3→3（另 `matchMedia` 11→11、`rAF` 11→11） | **可由现存数据直接复核** | ✅ 一致；注意是源码计数，非运行时注册数 |
| 算法微基准 ±0.2 ms | `geometry/microbenchmark.json`：`-0.1977 / +0.0776 / +0.1289 ms` | **可由现存数据直接复核** | ✅ 均在 ±0.2 ms 内 |
| 真实背景像素差接近 0 | `geometry/pixel_report.json`：四用例 `changed_sample_pct=0.0`（阈值 >8），`mean_abs_diff` 0–0.001；但 `diff_bbox` 非零、`max_abs_diff` 1–7 | **可由现存数据直接复核** | ✅ 报告表述成立，但应理解为「无阈值以上变化，存在 1–7 级 LSB 差异」 |
| Firefox UA 模拟降级 | `geometry/fallback_firefox_ua.json`：前后均 `filterCount=0`、`sdfState=null`、`backdrop-filter: blur(3px) saturate(1.4)` | **可由现存数据直接复核** | ✅ 一致；但仅 UA 模拟，非真机 |
| “修改前楔形接缝在修改后消失” | `screenshots/diag-header-left-6x.png`、`diag-header-right-6x.png` 等 32 张截图存在；Phase 1.1 已目检 | **可由现存截图人工复核** | ✅ 文件齐备；本阶段未重新目检，结论沿用前阶段记录 |
| 真实 Edge 渲染、`sdfState=active` | `geometry/geometry.json` 记录四用例均 `active`；采集脚本 `capture.mjs` 存在 | **数据可复核；采集过程只能转述** | 本阶段禁止重跑写文件脚本，无法重新验证浏览器执行过程 |
| 桌面 headless 重建耗时 +11.4 ms | `geometry/timings.json` 与 `timing_extra.json`：中位数 22.8→34.2 ms | **可由现存数据直接复核** | ✅ 数字存在；报告已正确标注为疑似噪声 |
| Safari/iOS 真机 | 无数据文件 | **当前无法复核** | BLOCKED，维持 |
| 真机 Firefox / 真机 GPU 性能 | 无数据文件 | **当前无法复核** | 仅有 UA 模拟与 headless |
| 三处 CSS 改动的历史完整回归 | `memory/2026-11-30.md:34` 有转述，原始报告/脚本不在工作区 | **只能由报告转述** | ⚠️ 无法独立复核原始断言输出 |

---

## 5. 后续基线建议

### 5.1 B1 是否可作为后续正式版本算法基线

**建议：可以。** 理由：

- 实际差异与 Phase 1.1 报告完全一致，单 hunk、无超范围改动；
- 唯一功能变化是角部切向权重，法向场、全部折射参数、滤镜、降级、监听机制经哈希与计数核验未变；
- 972 项几何断言 0 差异，四角连续性数据可由现存 JSON 复现。

建议把当前 `main.js`（含 B1）定为**后续折射算法基线**；B2/B3/C/D/E 继续留在实验目录，不进入正式代码。

### 5.2 三处 CSS 改动的处置建议

| 项 | 建议 | 说明 |
|---|---|---|
| A 主题按钮内容驱动尺寸 | **保留，但需单独审阅/批准** | 相对 main 是几何改动，有用户裁决与内联注释；不应作为 B1 附带项提交 |
| B `.section-muted` 暖灰 | **保留，单独审阅** | 材质/背景色修复，风险低；影响玻璃背景采样，视觉验收需基于当前背景 |
| C coarse 档 `min-height:44px` | **保留，单独审阅** | 触控可达性修复；影响移动几何基线，回退会改变按钮高度断言 |

三者应作为**独立提交单元**或至少在提交说明中逐条列出，不能笼统归入「B1 修复」。

### 5.3 后续视觉验收基线

以**当前工作树**（`main.js` 含 B1 + `style.css` 含 3 处改动 + `index.html` 未变）作为几何与视觉基线。即 `phase11/after/` 快照所代表的版本。

- 若后续回退或改写任一 CSS 改动，必须重新采集几何指纹，**不得沿用 972/0 的结论**。
- 高对比背景下的角部对照图应作为「算法缺陷修复」证据保留；真实背景像素差≈0 应作为「风格未变」证据，不应解读为「效果增强」。

### 5.4 是否需要额外真实设备测试

**需要，但不阻塞 B1 算法基线确认：**

1. Safari/iOS 真机：三级降级与玻璃可读性仍 BLOCKED；
2. 真机 Firefox：目前只有 UA 模拟；
3. 真机 GPU 性能：headless 计时不足以判定桌面档是否有真实开销变化；
4. 触屏档 44px 与 Reduced Motion 的真人验收（历史脚本已不在工作区）。

### 5.5 是否具备进入人工批准提交阶段的条件

**条件性具备：**

- 若拟提交内容**仅 B1**（`main.js` 单 hunk）：具备，证据链完整。
- 若拟提交整个工作树：必须先由人工逐条批准 A/B/C 三处 CSS 改动，并决定 `design/` 三契约文件与三份审计/实验报告是否纳入同一提交。
- 提交前还需处理（由人决定，本阶段不得执行）：`PHASE1_MATERIAL_LAB/` 下约 3,475 条未跟踪记录（主要是 Edge profile 缓存）不应进入提交；要么忽略、要么在批准后清理，不能盲提交。

---

## 6. 未解决问题与风险

1. **CSS 三处改动的历史原始证据缺失**：`HOME_VISUAL_FIX_REPORT.md`、`fix-verify.js`、`p1-verify` 不在工作区，当前只有内联注释与 memory 日志转述。
2. **几何基线与 main 不同**：当前几何基线含 CSS A/C 两处几何改动；若人工决定回退，必须重跑几何验收。
3. **真实背景对折射不敏感**：B1 的视觉价值主要在高对比诊断中可见，真实页面像素差≈0；不要期待用户感知到「更夸张」的效果。
4. **交界残留 <6°**：弧线/直边交界仍有小方向差；B1 消除的是 25° 级硬切换，并非数学上完全连续。
5. **headless 性能噪声**：桌面档表观 +11.4 ms 与微基准矛盾；真机 GPU 数据缺失。
6. **真机覆盖缺口**：Safari/iOS BLOCKED，Firefox 仅 UA 模拟，真机性能未测。
7. **实验目录体量**：大量 Edge profile 缓存未跟踪，提交/清理策略待人工决定。
8. **临时副本披露**：见文首审计边界声明中的 `/tmp/wj12-origin-*` 三个临时比对文件。

---

## 7. 阶段结论

Phase 1.2 独立只读审计完成：

- **B1 实施真实、范围精确、与报告一致**，可作为后续折射算法基线；
- **三处 CSS 改动归属清晰，均非 B1 的一部分**，建议保留但单独审阅/批准；
- **Phase 1.1 关键数字绝大多数可由现存数据直接复现**，少数项目只能转述或当前无法复核，已逐条标注；
- **工作区无实验文件误入正式源码目录**，无未报告的源码差异。

**本阶段到此停止，等待人工审阅与基线裁决；不自动提交、不部署、不进入下一阶段。**
