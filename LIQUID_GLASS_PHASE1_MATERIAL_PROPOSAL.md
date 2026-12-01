# WenJaper Liquid Glass 优化专项 — Phase 1：纯材质升级设计实验

- 日期：2026-12-01
- 阶段：Phase 1（设计实验；**本阶段不修改正式网站，完成后停止等待人工审阅**）
- 最高原则：**只更换材质，不改变任何现有按钮、导航栏、菜单及其他组件的形状、尺寸、位置和布局**
- 视觉基线：`git show main:index.html|style.css|main.js`（Phase 0 已实测与线上逐字节一致）
- 实验环境：`PHASE1_MATERIAL_LAB/`（项目内新建的独立实验目录，**未触碰正式 HTML/CSS/JS、未碰 design/ 契约、未 commit/push、未部署**）
- 渲染引擎：Microsoft Edge 158.0.4370.45（Chromium 内核，UA 命中折射路径），CDP headless + 真 SDF 折射（28/28 组 `sdfState=active`、filter 数恒为 4）

## 证据标记

| 标记 | 含义 |
|---|---|
| 【源码】 | 基线 `main` 文件，标注 `文件:行号` |
| 【实验】 | `PHASE1_MATERIAL_LAB/` 内 CDP 实测截图 / 几何指纹 / 像素统计，可复现 |
| 【数学】 | 等价移植 `buildSdfMap` 的独立脚本 `corner_math.py` |
| 【推测】 | 未做真机像素验证的判断 |
| 【BLOCKED】 | iOS Safari 真机未测 |

---

## 1. 当前材质问题与优化目标

Phase 0 把现状定性为「已有真实折射的 Layered Liquid Glass，缺陷在剖面与比例，不在功能」。Phase 1 据此只验证**纯材质变量**，几何全部冻结。

| 编号 | 问题 | 证据 | 本阶段目标 |
|---|---|---|---|
| P1 | 圆角切向分量用 `abs(px)>abs(py)` 硬切换，产生方向跳变 | 【源码】`main.js:384`；【数学】跳变 26.9°–41.5° | 验证连续权重替代方案，且不改观感 |
| P2 | 位移带过窄（gamma 2.2、band 14–22），像边缘扭曲而非厚透镜 | 【源码】`main.js:288-291` | 验证加宽带/放缓 gamma 是否在真实背景可见 |
| P3 | 菜单面板 strength 固定，位移/min 仅为小按钮 1/6 | 【源码】`main.js:970,980`；【数学】5.14% vs 30%+ | 验证单独提高菜单强度是否有效 |
| P4 | 背景透过率与模糊偏保守，菜单面板尤其不透光 | 【源码】`style.css:712-718`（blur18/sat1.6/白 0.62） | 验证更通透是否伤文字 |
| P5 | 边缘光/厚度已合格，但左上有轻微均匀感 | 【源码】`style.css:231-262` | 验证微调是否值得（预期不值得） |

**明确不做**（沿用 Phase 0）：色散、WebGL/WebGPU、React、新依赖、新玻璃组件、改 DOM、改背景场景、体系外材质路径、白描边、sheen 扫光、feTurbulence。

---

## 2. 各材质维度的设计分析

### 2.1 Refraction 折射

- **A 当前**：SDF 圆角矩形 + 中心零位移 + 向内采样 + 角部增益 1.20 + 切向「枝条」0.50。【源码】`main.js:325-404`
- **B1 连续角部**：把 `abs(px)>abs(py)` 换成角部局部坐标权重 `qx²/(qx²+qy²)`（竖直）与 `qy²/(qx²+qy²)`（水平）。法向分量、strength、band 全部不变，只改切向方向。【实验】`variants/B1/main.js:376-390`
- **B2 剖面加宽**：bandRatio 0.30→0.40、bandMax 22→40、gamma 2.20→1.80、bulge 0.06→0.08；strength 不变。仍然是 `t^gamma` 幂律，但更接近厚透镜。【实验】`variants/B2/main.js:288-291`
- **B3 菜单强度**：只在 `setupMenuRefraction` 内对 menu tier 乘 1.7（桌面 14→23.8、移动 10→17），其他三个组件完全不变。【实验】`variants/B3/main.js:978-984`

**数学验证（B1）**【数学】沿左上角圆弧每 3° 采样，比较相邻点位移方向角最大跳变：

| 几何 | A 最大跳变 | B1 最大跳变 | 改善 |
|---|---:|---:|---:|
| header 600×42 r=20 | 26.9° | 5.5° | 4.9× |
| 方形 120×120 r=24 | 41.5° | 5.8° | 7.2× |
| 圆形 44×44 r=22 | 28.1° | 4.4° | 6.4× |

B1 在 225°–255° 区间的方向角序列从「突变型」变为「近似线性」，与 Phase 0 D3 的推测一致。

**浏览器像素验证**【实验】高对比条纹背景（`screenshots/diagnostic/nav-refraction-diagnostic.png`、`corner-left.png`）：A/B2 在圆角处可见明显楔形折线；B1/E 把折线抹平为连续弧线。B1 是**已观察到**的视觉改善，不再只是数学推测。真实低对比背景上 B1 像素差为 0.000%（因为背景过于平滑，参见 §10）。

### 2.2 Transparency 透明度

C 变体把导航 tint 0.10→0.08（深 0.14→0.12）、sat 1.5→1.6（深 1.4→1.5）、菜单白 0.62→0.54（深 0.72→0.64）、菜单 blur 18→16/sat 1.6→1.7、按钮 tint 微降。【实验】`variants/C/style.css`

- 真实背景下导航区变化极小（mean_abs≈0.02/255），菜单面板变化可辨（浅色 0.811%、深色 1.34% 采样像素）。
- 背后紫色光晕更明显透出，菜单文字极值亮度完全不变（浅 `(14–249)`、深 `(15–231)`），说明**文字未被更亮的背景吃掉**。【实验】`geometry/pixel_report.json`
- 判断：**菜单面板透明度值得改，导航与按钮的 tint 收益极小**。

### 2.3 Thickness 厚度

厚度当前由三部分叠加：向内采样聚光 + CSS 顶部受光/底部遮蔽渐变 + inset 阴影。【源码】`style.css:71-73,191-193,247-262`

D 变体微调六个 `--edge-*` 参数并把渐变 stop 从 14%/10% 放宽到 18%/13%，【实验】`variants/D/style.css`。真实背景像素差仅 0.008%–0.159%，视觉上几乎不可辨。Phase 0 已判定现有方向性高光合格。**结论：D 不值得引入**。

### 2.4 Rim Lighting 边缘光

同 §2.3。没有出现白描边或均匀描边；左上受光/右下背光结构保持。【实验】`screenshots/nav-material-CD-detail.png`

### 2.5 Surface Reflection 表面反射

未引入任何新反射层。C 的菜单饱和度 1.6→1.7 是唯一影响「通透感」的改动，没有扫光、光斑或彩虹边。【实验】`variants/C/style.css`

---

## 3. A/B 对照截图

所有截图在 `PHASE1_MATERIAL_LAB/screenshots/`，均为 1440×900（桌面）或 390×844（移动）真实 Edge 渲染。并排图统一为「左 A 当前生产 / 右变体」。

| 对照 | 桌面浅 | 桌面深 | 移动浅 | 移动深 |
|---|---|---|---|---|
| A vs B1 角部连续 | `ab-B1-desktop-light.png` | `ab-B1-desktop-dark.png` | `ab-B1-mobile-light.png` | `ab-B1-mobile-dark.png` |
| A vs B2 剖面加宽 | `ab-B2-desktop-light.png` | `ab-B2-desktop-dark.png` | `ab-B2-mobile-light.png` | `ab-B2-mobile-dark.png` |
| A vs B3 菜单强度 | `ab-B3-desktop-light.png` | `ab-B3-desktop-dark.png` | `ab-B3-mobile-light.png` | `ab-B3-mobile-dark.png` |
| A vs C 透明/模糊 | `ab-C-desktop-light.png` | `ab-C-desktop-dark.png` | `ab-C-mobile-light.png` | `ab-C-mobile-dark.png` |
| A vs D 边缘光/厚度 | `ab-D-desktop-light.png` | `ab-D-desktop-dark.png` | `ab-D-mobile-light.png` | `ab-D-mobile-dark.png` |
| A vs E 综合 | `ab-E-desktop-light.png` | `ab-E-desktop-dark.png` | `ab-E-mobile-light.png` | `ab-E-mobile-dark.png` |

关键放大图：

- `screenshots/diagnostic/nav-refraction-diagnostic.png` — 导航在高对比条纹背景下的 A/B1/B2/E 折射对照（**B1 角部接缝改善的直接证据**）
- `screenshots/diagnostic/corner-left.png` — 左上角 5× 放大
- `screenshots/diagnostic/menu-refraction-diagnostic.png` — 菜单面板 A/B3 高对比折射对照
- `screenshots/menu-mobile-light-ACE.png`、`menu-mobile-dark-ACE.png` — 真实背景移动菜单 A/C/E 三列对照（**C 通透度改善的直接证据**）
- `screenshots/nav-material-CD-detail.png` — 真实背景导航 C/D 放大对照

原始 28 张单图命名规则：`{A|B1|B2|B3|C|D|E}-{desktop-light|desktop-dark|mobile-light|mobile-dark}.png`。

---

## 4. 不同组件的推荐材质参数

四个组件共用 `buildSdfMap`，因此 B1 自动覆盖全部；其余按组件分别决定。

| 组件 | 推荐 | 具体参数 | 理由 |
|---|---|---|---|
| 导航栏 `.site-header` | **仅 B1** | 切向权重改连续；tint/blur/sat/rim 全部保持 A | B1 修复真实接缝；C 在导航上像素差≈0，D 不可辨，不值得动 |
| 菜单面板 `.nav-links` | **B1 + C（菜单部分）** | 白 0.62→0.54（深 0.72→0.64）、blur 18→16、sat 1.6→1.7 | 通透度改善可辨且文字极值不变；B3 在此**不推荐**（见下） |
| 主题按钮 `.theme-toggle` | **仅 B1** | tint 保持 0.45/0.55，blur 6px 保持 | C 的 tint 改动像素差≈0；按钮已有足够通透度 |
| 回顶按钮 `.to-top` | **仅 B1** | tint 保持 0.42/0.52，blur 6px 保持 | 同上 |

**B3 单独说明**：把菜单 strength ×1.7 后，高对比条纹下边缘弯折确实更强（`diagnostic/menu-refraction-diagnostic.png`），但真实背景下像素差仅 0.009/0.006（≈0），因为菜单面板白底 0.62/0.72 把折射信号盖住了。单独提强度**性价比低**；若未来要提高菜单折射可见度，应优先降低面板 tint（即 C），而不是加 strength。

---

## 5. 浅色与深色主题参数

| 参数 | 浅色 A → 推荐 | 深色 A → 推荐 |
|---|---|---|
| `--nav-tint-alpha` | 0.10 → **0.10（不变）** | 0.14 → **0.14（不变）** |
| `--nav-sat` | 1.5 → **1.5（不变）** | 1.4 → **1.4（不变）** |
| 菜单 `background` | rgba(255,255,255,0.62) → **0.54** | rgba(24,27,36,0.72) → **0.64** |
| 菜单 blur / sat | 18px / 1.6 → **16px / 1.7** | 同左（深色菜单共用同一声明，见 `style.css:731`） |
| 导航 `--edge-*` 六项 | 全部不变 | 全部不变 |
| SDF `REFRACTION` | B1 连续角部权重（与主题无关） | 同左 |

深色主题菜单文字极值亮度 A/C/E 完全一致 `(15,231)/(17,234)/(26,243)`，透明度改动未伤可读性。【实验】

---

## 6. 桌面与移动端参数差异

| 维度 | 桌面（1440×900） | 移动（390×844, coarse） |
|---|---|---|
| B1 角部连续 | 生效（所有 SDF 实例） | 生效（所有 SDF 实例） |
| C 菜单透明 | 桌面无菜单面板，不生效 | **主要收益场景**（0.811% / 1.34% 像素变化） |
| C 导航 tint | 像素差≈0，不建议 | 像素差≈0，不建议 |
| B2 剖面加宽 | 高对比下可见，真实背景≈0 | 同左 |
| B3 菜单强度 | 桌面菜单无 SDF 作用点，不生效 | 高对比下可见，真实背景≈0，不建议 |
| 移动档 `REFRACTION.mobile`（strength10/band12–18/margin40） | 不适用 | **保持不变**，B1 只改切向分支，B2/B3 不推荐 |

移动端 C 的 `.nav-links.menu-refraction` 声明被重复写入 `@media (max-width:900px)` 块内，与基线 `style.css:743-750` 的源顺序一致，不产生新选择器或新滤镜。【实验】`variants/C/style.css`

---

## 7. 几何一致性验证结果

**这是本阶段强制验收项，结论：PASS。**

方法：每个变体/主题/视口在真实 Edge 加载后，通过 CDP `getBoundingClientRect()` + `getComputedStyle()` 采集 13 个关键选择器（`.site-header`、`.nav`、`.brand`、`#nav-toggle`、`#nav-links`、`#nav-links a`、`.nav-cta`、`#theme-toggle`、`.to-top`、`.theme-toggle-track`、`.theme-toggle-thumb`、`.hero h1`、`.nav-links-shadow`）的 `x/y/w/h` 与 geometry 计算样式（`width/height/padding/margin/borderRadius/transform/position/display/gap/fontSize/lineHeight/borderWidth/inset`），与 A 逐字段比对，容差 0.05px。

| 项目 | 结果 |
|---|---|
| 总断言数 | **28 组 × 13 组件 × 17 字段 = 6,188 项** |
| 几何差异 | **0**（`geometry/geometry_report.json`: `total_diff = 0, pass = true`） |
| 组件边界坐标 | 全部一致（例：header `x=451.7, y=14, w=521.59, h=51` 在 A/B1/B2/B3/C/D/E 完全相同） |
| 宽高 / 圆角 / 文字图标位置 | 全部一致（theme-toggle `x=783.05, y=240.13, w=489.45, h=54` 六变体相同） |
| filter 数量 | 恒为 4（未增加节点） |
| 几何声明静态扫描 | 生成器自检 `geometry_decls = 0`（`generate_variants.py`，正则匹配属性声明，避免 `max-width` 误报） |

像素差异的区域也全部落在玻璃组件范围内（如 D 桌面浅色 bbox `[452,14,973,65]` 即导航胶囊；B3 移动 bbox `[101,78,369,372]` 即菜单面板），没有任何边界外扩张或轮廓偏移。【实验】

---

## 8. 性能变化与兼容性风险

| 风险 | 评估 | 证据 |
|---|---|---|
| SDF 重建耗时 | headless 软渲染噪声大（A 9.0–30.5ms、B2 14.0–38.1ms、E 11.4–33.3ms），**不能作为性能结论**；B1 只改数学分支、不增循环与采样，理论开销≈0【推测】 | `geometry/geometry.json` `sdf.rebuildMs` |
| 滤镜/监听器 | 28/28 组 filter 数 = 4；未新增 ResizeObserver / matchMedia | 【实验】 |
| 位移图尺寸 | B1/B3 不改 margin/band（B3 只改 strength，map 尺寸不变）；B2 不推荐 | 【实验】 |
| 帧率 | 本阶段未测（headless `--disable-gpu` 不代表真机）；Phase 0 真 Edge 带负载 avg 60fps 是基线 | 【历史】 |
| Safari / Firefox | B1/B2/B3 是 JS SDF 改动，UA 不命中路径不受影响；C 改 CSS 声明会同步改变 blur-only 观感（更通透），需在真机复核 | 【源码】`main.js:436-438` |
| iOS Safari | **BLOCKED**，无真机；不得以模拟器结论声称通过 | 【BLOCKED】 |
| 工作树未提交改动 | 正式 `style.css` 有 3 处未提交改动（theme-toggle 宽度、联系区背景色、44px 触控高度），实验基线取自 `main`。**实施前必须先决定这 3 处是否成为新基线**，否则几何冻结的比对基准不一致 | 【源码】`git diff -- style.css` |

---

## 9. 最终推荐方案

**只推荐两项，其余全部撤回：**

### 推荐 1（P1，建议实施）：B1 角部切向连续

- 收益：消除圆角处真实可见的楔形接缝；数学跳变 26.9°–41.5° → 4.4°–5.8°；高对比像素证实
- 成本：`main.js` 单函数内约 10 行替换，零几何改动、零新节点、零新监听
- 风险：低；真实背景观感几乎不变（像素差 0.000%），属于「只修缺陷、不改风格」
- 判定：**有充分证据，建议进入实施审批**

### 推荐 2（P2，可选实施）：C 的菜单面板部分

- 收益：移动菜单更通透，紫色光晕透出，文字极值亮度不变
- 成本：3 条 CSS 声明（background ×2 浅/深、blur/sat ×1）
- 风险：低-中；深色主题在真机上的观感需复核
- 判定：**建议实施，但仅限菜单面板；导航/按钮 tint 与 sat 改动撤回**

### 不推荐

| 项 | 原因 |
|---|---|
| B2 剖面加宽 | 真实背景像素差≈0，收益不可见；增加参数不确定性 |
| B3 菜单强度 | 真实背景像素差≈0；面板 tint 才是限制因素 |
| D 边缘光/厚度 | 像素差 0.008%–0.159%，Phase 0 已判定现有实现合格 |
| E 综合 | 在真实背景上几乎等同 C，叠加未带来额外收益；符合「不叠加未验证变量」纪律 |

**最终判断标准**：用户看到的是同一套按钮、同一条导航栏。B1 修掉的是已有材质的光学缺陷；C 只让移动菜单更通透。没有任何组件形状、尺寸、位置、圆角、文字排布发生变化（§7 六千余项断言 0 差异）。

---

## 10. 尚未解决的问题

1. **背景纹理对折射不敏感**（Phase 0 D6 延续）：真实 `.bg-scene` 是大半径渐变 + 细颗粒，即使 SDF 剖面明显变化（B2），真实背景像素差仍≈0。**这是纯材质升级的根本天花板**：在不动背景场景的前提下，「明显更真实的折射」在真机上很难被肉眼察觉。本报告不建议改背景，如实记录此限制。
2. **iOS Safari 真机 BLOCKED**：所有结论仅覆盖 Chromium 折射路径 + blur-only 的静态观感；WebKit 的 `backdrop-filter: url()` 行为无证据。
3. **性能数据不足以定论**：headless 软渲染的 `sdfRebuildMs` 波动大；需在真 Chromium（非 headless）上复测 B1 前后。
4. **深色主题菜单通透度**仅在 headless 静态截图验证，真机可能受 OLED/色温影响。
5. **工作树 3 处未提交 CSS 改动**尚未裁决是否纳入基线；实施 Phase 1 前必须先解决。
6. B1 的角部连续性在高对比背景证实，**是否在真实设备某些角度产生可见改善**仍需真机目检（当前真实背景像素差为 0）。

---

## 附：简明材质参数修改清单

> 以下为**建议清单，未实施**；实施需人工批准。行号基于 `main` 基线。

### JS：`main.js`（推荐 1）

| 位置 | 当前 | 改为 |
|---|---|---|
| `main.js:378-388`（`buildSdfMap` 内 `if (corner)` 分支） | `if (Math.abs(px) > Math.abs(py)) { uy += ... } else { ux += ... }` | `const denom = qx*qx + qy*qy \|\| 1e-6; const wVertical = qx*qx/denom; const wHorizontal = qy*qy/denom; ux = clamp(ux + clamp(px/hw,-1,1)*ft*wHorizontal, -1,1); uy = clamp(uy + clamp(py/hh,-1,1)*ft*wVertical, -1,1);` |
| `REFRACTION` 全部参数（`main.js:285-305`） | — | **不变** |
| 其他三个滤镜构造 / scale / region | — | **不变** |

### CSS：`style.css`（推荐 2，仅菜单面板）

| 位置 | 当前 | 改为 | 预期效果 |
|---|---|---|---|
| `style.css:716`（移动 `.nav-links` background） | `rgba(255,255,255,0.62)` | `rgba(255,255,255,0.54)` | 浅色菜单更通透，背后光晕透出 |
| `style.css:731`（`body.dark .nav-links`） | `rgba(24,27,36,0.72)` | `rgba(24,27,36,0.64)` | 深色菜单同步更通透 |
| `style.css:717-718,748-749`（`.nav-links` 与 `.nav-links.menu-refraction`） | `blur(18px) saturate(1.6)` | `blur(16px) saturate(1.7)` | 保留背景柔化，提升色彩通透 |

### 明确不改

`--nav-tint-alpha`、`--nav-sat`、`--nav-blur`、`--edge-*`（六项）、`--glass-*`、`--l1-*`、`--l2-*`、`REFRACTION.mobile`、四个 filter ID、`data-sdf-lens` 接口、UA 门控、`.bg-scene`、任何 DOM/几何属性。

### 复现方式

```bash
cd PHASE1_MATERIAL_LAB
python generate_variants.py      # 从 base/（git show main）生成 A/B1/B2/B3/C/D/E
node capture.mjs                 # 28 组 CDP 截图 + 几何指纹
python analyze.py                # 几何一致性 + 像素差异 + 并排图
python corner_math.py            # B1 角部方向连续性数学验证
```

**本阶段到此停止，等待人工审阅和批准，不自动进入正式实施。**
