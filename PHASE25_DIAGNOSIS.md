# PHASE25_DIAGNOSIS.md — Phase 2.5 光学与形态问题诊断报告

> 依据人工验收结论（B1–B4 不通过、B6/B7 待改进、B5 通过作为基准），对 `prototype/` 三件套做代码级诊断。
> 问题 A 根因已通过**三盒对照实验实证**（非猜测），证据：`prototype/screenshots/phase25-diag-region-{b1-css-blur,b2-region100,b3-region160}.png`。

---

## A. 为什么模糊只出现在中间矩形？（B1–B4 不通过的根因）

### 现象
玻璃中心磨砂正常，贴近边框（尤其圆角）内侧一圈没有材质效果，露出锐利背景或发白发透。

### 根因：filter region 恰好等于元素边界，高斯模糊在边界处"卷积出界"

**代码位置**：`prototype/lab.js`

- L347–348：滤镜 region 被显式钉死在元素 bbox：
  ```js
  filter.setAttribute('x', '0'); filter.setAttribute('y', '0');
  filter.setAttribute('width', '100%'); filter.setAttribute('height', '100%');
  ```
- L350–353：`feGaussianBlur in="SourceGraphic" stdDeviation=扩散值` 在该 region 内处理 backdrop。

**机制**：SVG 滤镜的输入在 region 之外视为**透明**。当 region 恰好 = 元素边界时，`feGaussianBlur`（σ=8–16px，需要边界外 ~3σ 数据）在四边卷积时拿不到外侧像素 → Chromium 按透明填充 → **边缘一圈 backdrop alpha 衰减**：磨砂层变透、发白，网格/背景纹理出现未完全模糊的残影。`feDisplacementMap` 的边缘向外采样（见问题 B）同样出界取到透明，加剧了这一圈异常。中心距边界 > 3σ，不受影响——所以看起来是"中间一块矩形有材质"。

**实证**（`diag25-region.html` 三盒对照，同一 blur 12px）：
| 配置 | 边缘表现 |
| --- | --- |
| CSS `blur(12px)`（基准） | 中心到边缘连续均匀（Chromium 对 CSS blur 用 clamp-to-edge，无透明衰减） |
| `url(#f100)` region=0,0,100%,100%（**当前实验室配置**） | 边缘内侧一圈白雾衰减带 + 网格残影 |
| `url(#f160)` region 外扩 160% | 与 CSS 基准一致，边缘连续 → **修复方案预演有效** |

**B5（深色环境）为什么通过**：深色 tint 加成 +0.2 使玻璃更"实"，衰减圈被 tint 掩盖；且深色底对比低，残影不显眼。修复 region 后 B5 行为不变（深色 tint 逻辑不动）。

### 修改方案
1. 滤镜 region 外扩：margin = 48px（覆盖 blur 16px 的 3σ=48 与折射上限 40px），region = `x=-(m/w)%, y=-(m/h)%, width=(w+2m)/w%, height=(h+2m)/h%`，随元素尺寸动态设置。
2. 位移图 canvas 重排：canvas 尺寸 = region 尺寸（(w+2m)×(h+2m)），SDF 圆角矩形绘制在 canvas 中元素 bbox 对应的位置（偏移 m）→ `feImage`（占满 region，preserveAspectRatio=none）1:1 对齐元素，折射/扩散覆盖完整圆角容器（中心、四边、四角无断层）。

### 兼容风险
- region 外扩后 backdrop 采样区域随之扩展——这是 filter-effects-2 规范行为（backdrop 输入 = backdrop root ∩ filter region），Chromium 遵循；滤镜处理面积增大 ~1.5–2 倍，但位移图只在初始化/resize 重生成，运行时仍是合成器友好的 backdrop-filter。
- Firefox/Safari 不走 SVG 折射链（blur-only 基类），不受影响。
- margin 固定 48px：若滑杆把 blur 拉到 16px 上限、折射拉到 40px 上限，均在余量内。

---

## B. 为什么折射像塑料膜？

**代码位置**：`prototype/lab.js`

- L306–307：`ux = nx * f; uy = ny * f` —— 位移向量沿**外法线向外**；
- L308–309：`R/G = 127.5 + u*127.5`；L360：`scale = 强度 × 2` → feDisplacementMap 在边缘把采样点向外推，边缘显示"更外侧的内容被拉进来" → **边缘内容向外放大拉伸** = 放大镜/塑料袋套住物体的观感；
- L334：`band = clamp(min(w,h)*0.3, 12, 48)` —— 带宽窄（大元素仅 12–48px），形变集中在一圈细带内，密度过高像"绷紧的膜"；
- L305：`f = pow(t, 2.2)` —— 内边界过渡尚平滑，但单向法向拉伸缺乏真实玻璃边缘的"压缩聚光"特征。

**机制总结**：真实玻璃边缘是厚度/曲率导致的**局部压缩型折射**（内容向边缘内侧聚拢、密度增大），而当前实现是均匀向外拉伸，方向反了；叠加窄带 + 高强度，就是塑料膜感。仅降低强度不改变方向与剖面，无法解决。

### 修改方案
1. **位移方向反转为向内**：`ux = -nx*f`（边缘处内容从内侧采样 → 压缩聚拢）。
2. **带宽扩大**：`band = clamp(min(w,h)*0.24, 20, 72)`，形变带更宽更柔。
3. **剖面 C1 连续**：`f = t*t*(3-2t)`（smoothstep），内边界位移值与导数同时为 0，无"变形边界"。
4. **角部曲率增益**：圆角区（qx>0 && qy>0）f × 1.15，模拟圆角曲率更大的弯折——四角有二维变化而非直边复制。
5. 默认强度 14px → 10px，上限保留 40px 供对照。

**验证方式**：实施后重做 ON/OFF 逐像素对照（`phase25-diag-refraction-{on,off}.png`），要求：中心平整、四边与四角连续弯折、无整面噪声、无拉伸感。

### 兼容风险
- 位移方向反转不影响兼容性（同一滤镜结构）；`feImage` 位图分辨率增大（含 margin），生成耗时略增（一次性）。

---

## C. 为什么高光像白色边框？

**代码位置**：`prototype/lab.css` —— 四层连续白色边缘叠加：

| 层 | 位置 | 值 | 效果 |
| --- | --- | --- | --- |
| ① border | L113 | `1px solid rgba(255,255,255,0.34)` | 全周均匀白描边 |
| ② box-shadow | L118–119 | `inset 0 1px 0 rgba(255,255,255,0.9)` + `inset 0 0 24px rgba(255,255,255,0.14)` | 顶部白线 + 内侧 24px 白渗光 |
| ③ ::after | L201–204 | `inset 1px 1px 0 0 (0.55白)` + `inset -1px -1px 0 0 (0.66白)` | 左上/右下再补两条白线 → 四向白线全覆盖 |
| ④ .g-arc | L177–183 | conic-gradient 白环，峰值 0.92 | 锥形受光环，几乎全周发白 |

**机制**：四层都是**恒定白色、全周连续**，与背景环境零关联 → 视觉上就是"用白描边模拟透明"。`.g-spec`（指针光斑）是局部现象，本身没问题，但叠在白边轮廓上加重了"人为叠加"感。

### 修改方案（透明 ≠ 白色）
1. border 降为 `rgba(255,255,255,0.08)`（保留 1px 布局占位与极弱边缘定义，避免 FLIP 测量/尺寸变化）。
2. 删除 `.glass` 的顶部 inset 白线与 24px 白渗光。
3. `::after` 重做：**顶部受光面渐变**（white 0.30 → 0，28px 衰减，linear-gradient + mask 限制在上边缘）+ **底部/侧边环境遮蔽**（`inset 0 -1px 0 rgba(15,23,42,0.10)` 类暗化内缘）——高光只出现在受光方向，暗化提供体积感，不再四向描白。
4. `.g-arc` 改为**环境反射弧**：conic 只在顶部受光 ~180° 内有值（峰值 0.22，浅色）/ 0.30（深色），用 mask 渐变柔化，不再全环。
5. `.g-spec` 保留但峰值与深浅环境联动（浅 0.45 / 深 0.5）。

### 兼容风险
- 弱化白边后，浅色纯底（白背景）下玻璃定位主要靠 tint + 阴影 + 折射边缘——A 方案（极致透明）下刻意如此，B/C 方案有足够 tint 兜底。
- `mask-composite: exclude` 语法已在使用（g-arc），无新增兼容面。

---

## D. 为什么导航栏过于圆？

**代码位置**：`prototype/lab.css`

- L500：`.nav-capsule { --radius: var(--g-r-pill) }` = 999px（高 ~48px → 端部为完整半圆）
- L528：`.nav-indicator { border-radius: 999px }`（选中 pill）
- L539：`.nav-link { border-radius: 999px }`
- L604：`.dock-pill { --radius: var(--g-r-pill) }`（Dock 同为全胶囊）

**机制**：容器高 48px、宽约 360px，999px 圆角使两端呈半圆 → 宽高比不足时整体近似椭圆按钮；容器、选中 pill、链接三层统一全圆角，层次感为零。

### 修改方案（容器与 pill 分离，三组方案控件切换）
| 方案 | 容器 --nav-r-c | 选中 pill --nav-r-p | Dock --dock-r | 定位 |
| --- | --- | --- | --- | --- |
| A 方正 | 16px | 11px | 16px | 横向比例最明确 |
| B 平衡（默认） | 20px | 14px | 20px | 悬浮感与形态平衡 |
| C 软胶囊 | 26px | 18px | 24px | 接近胶囊但非全圆 |

- `html[data-navshape]` 驱动，工具栏分段控件实时切换；
- 收缩态不改圆角（避免滚动中重绘），只保留 tint/padding 形变；
- Dock 同时修正：`bottom: calc(env(safe-area-inset-bottom,0px) + 16px)`、padding 收紧（10/14 → 8/10）、图标 46→44px（≥44px 触摸目标）、主按钮比例联动。

### 兼容风险
- 无新增兼容面；`border-radius` 变量化后收缩态 transition 只涉及 transform/opacity/tint（红线不破坏）。

---

## 诊断结论一览

| 问题 | 根因 | 实证 | 修复核心 |
| --- | --- | --- | --- |
| A 材质断层 | filter region=100% → blur/位移边界出界透明填充 | 三盒对照截图 | region 外扩 48px + 位移图按 region 重排 |
| B 塑料膜 | 位移向外拉伸 + 窄带 + 单向剖面 | 代码语义分析 | 向内压缩 + 宽带 + smoothstep + 角部增益 |
| C 白色边框 | 四层恒定白边堆叠 | 四处代码位置 | 全部弱化/重定向为受光面 + 环境遮蔽 |
| D 导航过圆 | 容器/pill/Dock 全部 999px | 四处代码位置 | 圆角分离 + 三组方案切换 |

按任务书指示，诊断完成后直接进入实施（不等待重复确认）。
