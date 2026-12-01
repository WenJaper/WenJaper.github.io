# WenJaper Liquid Glass 视觉质量优化专项 — Phase 0 现状审计与技术研究

- 审计日期：2026-12-01
- 阶段：Phase 0（严格只读；完成后停止，等待人工审阅）
- 代码基线：`HEAD = main = origin/main = b5e8365a93d0f91dcb446098a0a4ec84eb0b5860`
- 线上核对：`https://wenjaper.github.io/` 的 `index.html`、`style.css`、`main.js` 与 `main` 分支 blob **逐字节一致**（SHA256/diff 实测，见 §0.2）
- 工作树状态：仅 `style.css` 有 3 处未提交改动（主题开关宽度、联系区背景色、触控 min-height），**不涉及折射滤镜核心**；`design/` 目录含 v2.1 正式契约，会话期间出现但为未跟踪文件，本报告只读引用
- 执行边界：未修改任何正式源码、prototype、CSS/JS/HTML；未执行 git commit/push；未安装依赖；未修改线上；隔离实验仅写入系统临时目录 `C:\tmp\wenjaper-phase0-live\`

## 0. 证据标记与审计口径

| 标记 | 含义 |
|---|---|
| 【源码】 | 直接引自当前工作树文件，标注 `文件:行号`；行号以本次 Read 输出为准 |
| 【数学】 | 将 `main.js:325-404` 算法等价移植到隔离 Python 脚本后的数值结果，脚本在 `C:\tmp\wenjaper-phase0-live\sdf_analysis.py` |
| 【历史】 | 项目内既有报告/验收记录，标注 `文件:行号`；其结论不自动等同于当前实现 |
| 【线上】 | 对 `https://wenjaper.github.io/` 静态资源的抓取与 diff |
| 【推测】 | 未做真机/浏览器像素验证的工程判断 |
| 【BLOCKED】 | 契约明确要求真机验证而当前未满足 |

### 0.1 基准澄清

- `main` 与线上一致，因此性能/视觉现状以 `main` 为准；工作树的 3 处 CSS 改动只影响主题按钮尺寸与联系区色温，会在涉及处单独标注。
- `design/PROJECT_DESIGN_CONTRACT_v2.1.md:3` 声明 2026-12-01 经用户批准生效并正式替代 v2.0；`design/CONTRACT_V2.1_FINAL_PENDING.md:7` 确认合入已完成。历史文档 `SITE_ARCHITECTURE_AUDIT.md:90-91`、`DESIGN_SYSTEM_SPEC.md:6`、`PHASE0_FINAL_REVIEW.md:199` 仍写“v2.0 草案未生效”，属旧快照，**不得据此判定当前契约状态**【历史】。
- v2.1 生效契约位于未跟踪的 `design/` 目录；其治理效力来自用户批准记录，不等于已提交到 Git。本审计不改动其状态。

### 0.2 线上与本地一致性实测

```
本地工作树：index.html 15160B / main.js 55132B / style.css 52773B（CRLF，core.autocrlf=true）
线上/main ：index.html 14920B / main.js 53998B / style.css 51266B（LF）
diff 结果 ：live vs `git show main:index.html|main.js|style.css` 三个文件均无差异
```
【线上】

---

## 1. 当前技术架构图

```mermaid
flowchart TD
    A["index.html 内容层<br/>site-header / nav-links / theme-toggle / to-top / now-line / btn-ghost"] --> B
    B["style.css 材质层<br/>tokens L1/L2 · .glassy · @supports · .no-glass<br/>导航方向性边缘光影 ::before/::after"] --> C
    C["main.js 能力层<br/>setupGlassSupport / setupHeaderRefraction<br/>setupMenuRefraction / setupButtonRefraction<br/>setupNavTextAdapt / setupThemeDock / setupMagneticButtons"] --> D
    D["SVG defs#sdf-defs<br/>4 个 filter：sdf-lens / sdf-lens-menu<br/>sdf-lens-theme / sdf-lens-totop"] --> E
    E["每个 filter = feImage(位移图) → feDisplacementMap<br/>color-interpolation-filters=sRGB<br/>scale = strength × 2"] --> F
    G["buildSdfMap(w,h,radius,tier)<br/>canvas 逐像素生成圆角矩形 SDF 位移场<br/>R=X 分量 / G=Y 分量 / 127.5=零"] -->|data:image/png;base64| E
    F --> H["浏览器 backdrop-filter: blur() saturate() url(#filter)"]
    H --> I{"能力分支"}
    I -->|Chromium UA 命中| J["折射态：blur → saturate → 位移<br/>中心零位移 / 边缘向内采样"]
    I -->|Safari / Firefox 等其他引擎| K["blur-only 液态玻璃（同一 tint/sat 参数）"]
    I -->|CSS.supports 无 backdrop-filter| L[".no-glass 高不透明实色面板"]
    M[".bg-scene 固定背景<br/>暖白渐变 + 静态颗粒 PNG + 静态 radial 光斑"] --> H
    N["ResizeObserver ×4 + matchMedia(TIER_MQ) ×3<br/>rAF 合并 / 幂等守卫 / 解码 probe / dataset.sdfRebuildMs"] --> G
```

架构要点【源码】：
- SVG 容器在 `index.html:19-21`，`defs#sdf-defs` 由 JS 注入 4 个滤镜：`main.js:463`、`970`、`1053`、`1054`；CSS 引用见 `style.css:275-276`、`748-749`、`655-662`。
- 位移图生成 `buildSdfMap` 在 `main.js:325-404`；滤镜节点构造 `createSdfFilter` 在 `main.js:407-423`。
- 桌面/移动分档由 `TIER_MQ = (max-width:900px), (pointer:coarse)` 决定（`main.js:310-315`）；移动档覆盖 `strength/band/margin`（`main.js:298-304`）。
- 折射类仅在 Chromium UA 命中且资源校验通过后挂载（`main.js:436-438`、`519-572`）；其他引擎保持 blur-only（`style.css:299-307`）。
- 文字可读性由 `setupNavTextAdapt` 的 `elementsFromPoint` 内容侧信号 + 低上限 tint 维持（`main.js:591-650`），不是逐像素背景采样。

---

## 2. 当前玻璃效果能力清单

### 2.1 已实现且验证通过

| 能力 | 证据 | 说明 |
|---|---|---|
| `backdrop-filter` blur+saturate 液态玻璃 | 【源码】`style.css:187-210`；【历史】`IMPLEMENTATION_PLAN.md:5-10` | L1/L2 分档，已部署 |
| 三层降级链：折射 → blur-only → 实色 | 【源码】`style.css:274-307`、`279-285`；【历史】`v2.1:126` | 契约 MUST，链路完整 |
| 4 个实例 SDF 折射（header / 菜单 / 主题钮 / 回顶钮） | 【源码】`main.js:425-582`、`956-1025`、`1039-1121`；【线上】三文件与 main 一致 | 仅 Chromium |
| 中心严格零位移、仅边缘窄带向内采样 | 【源码】`main.js:360-370`；【数学】中心 dist=-21px < band=14px，u=0 | 区别于整面扰动 |
| 圆角矩形 SDF 法线 + 角部增益 | 【源码】`main.js:344-358`、`366-369` | 角部曲率 ×1.20 |
| 方向性边缘光影（左上受光、右下背光） | 【源码】`style.css:226-263` | 6 参数，非均匀白描边 |
| 移动端分档（强度/带宽/margin 降低） | 【源码】`main.js:298-304`、`310-315`；`style.css:784-814` | 折射未因移动端统一关断 |
| `data-sdf-lens` 声明式扩展接口 | 【源码】`main.js:1035-1058` | 当前无 DOM 使用，属预留 |
| 水滴菜单 + 独立阴影层 | 【源码】`main.js:52-99`、`121-148`；`style.css:706-762` | 规避 clip-path/box-shadow 与 backdrop root 问题 |
| 幂等守卫、rAF 合并、解码 probe、重建耗时记录 | 【源码】`main.js:440-444`、`481-508`、`519-581`、`1014-1023`、`1108-1120`；【历史】`REPAIR_PHASE_B_CODE_REVIEW.md:90-93` | 未发现重复滤镜/重复监听 |
| 历史回归断言 | 【历史】`REPAIR_PHASE_A_VALIDATION.md:26-40,74`（32 PASS）、`REPAIR_PHASE_B_IMPLEMENTATION.md:92`（17/17）、`MOBILE_REGRESSION_TEST.md:6-25`（19/19）、`IMPLEMENTATION_PLAN.md:7`（合计 51/51） | 自动化测试；手工目检仍需 |

### 2.2 已实现但效果不足 / 有数学缺陷

| 项 | 证据 | 具体问题 |
|---|---|---|
| 位移场剖面过于窄、过于集中 | 【源码】`main.js:288-294`；【数学】§4.1 | 14px 带内 4px 处仅剩 50%，10px 处仅 0.93px/14px；更像“边缘扭一下”而非有厚度透镜 |
| 跨尺寸比例不一致 | 【源码】`main.js:288-304`、`338`；【数学】§4.1 | header 位移/min=30.98%，菜单仅 5.14%；小按钮 29.6–32.5% |
| 圆角切向分量方向硬切换 | 【源码】`main.js:376-394`；【数学】§4.1 | header 左上角弧线/直边交界约 50° 字段跳变；方角 45° 处 20.6°→70.4° |
| 导航高光是 CSS 渐变叠加，非法线驱动 | 【源码】`style.css:247-262` | 已有方向性，满足“避免均匀描边”；但不随 SDF 法线/光源实时变化 |
| 自适应 tint 非像素读取 | 【源码】`main.js:584-590` | 用内容命中近似，已在注释中如实说明，不能声称环境反射 |
| 生产未采用原型改良剖面 | 【源码】`main.js:291`、`338` vs `prototype/lab.js:331-334,350,364` | 原型已改 smoothstep / band 20-72 / strength 10；生产仍是 gamma 2.2 / band 14-22 / strength 14 |

### 2.3 尚未实现但值得评估（非立即实施）

- 圆角切向连续化（仅修正现有字段，不新增材质路径）【数学】。
- 按组件尺度归一化的 band/strength（在同一 `REFRACTION` tier 结构内扩展，不走新架构）【数学】【推测】。
- 真机 Safari/iOS 验证当前 blur-only 与折射降级观感【BLOCKED】。

### 2.4 技术上可行但不值得引入

- 色散：当前需每实例 3 个 displacement + feColorMatrix + screen blend，历史计划把它列为 WebGL 复议触发条件，且从未试验【历史】`LIQUID_GLASS_TECHNICAL_PLAN.md:16`、`REPAIR_PHASE_B_IMPLEMENTATION.md` 无相关记录。
- WebGL/WebGPU/React/构建链/Three.js/CDN：历史多处明确否决【历史】`LIQUID_GLASS_AUDIT.md:36`、`LIQUID_GLASS_TECHNICAL_PLAN.md:22-23`、`TASK3_MATERIAL_PROPOSAL.md:38-41`。
- `feTurbulence` 动态噪声、sheen 扫光、白色 border、漂浮 blob：契约禁止或已移除【历史】`DESIGN_SYSTEM_SPEC.md:180-183`、`PHASE25_OPTIMIZATION_REPORT.md:35-38`。
- 移动端 filter 节点惰性化：历史评审认为收益极小，建议保持【历史】`REPAIR_PHASE_B_CODE_REVIEW.md:84`。

---

## 3. 现有实现的视觉缺陷

按“证据强度 > 主观判断”排序；只有 D1–D3 有可复现数学证据，其余为历史记录或推测。

### D1 位移场是窄带边缘扭曲，不是厚透镜剖面
【源码】`main.js:291,338,360-365`；【数学】

桌面参数：`strength=14px, band=clamp(min×0.30,14,22), gamma=2.20`。以 band=14px 为例：

| 距边界内深度 | t | curve=t^2.2(1+0.06sinπt) | 法向位移 |
|---:|---:|---:|---:|
| 0px | 1.000 | 1.000 | 14.00px |
| 2px | 0.857 | 0.731 | 10.23px |
| 4px | 0.714 | 0.499 | 6.99px |
| 6px | 0.571 | 0.309 | 4.33px |
| 10px | 0.286 | 0.067 | 0.93px |
| 14px | 0 | 0 | 0 |

结论：约 93% 的位移集中在最外侧 4px，中心大面积完全平整。它**确实产生了真实折射**（`feDisplacementMap` 改变采样坐标），但数学上更接近“边缘高梯度薄壳”，而非 Apple 那种随形态变化的厚介质 lensing。是否“看起来不够好”仍需 A/B 视觉验收；数学事实是无可争议的。

### D2 不同尺寸组件视觉比例不一致
【源码】`main.js:288-304,338`；【数学】

| 组件 | 尺寸 | band/min | 最大位移/min |
|---|---|---:|---:|
| header | 600×42 | 33.33% | 30.98% |
| 菜单面板 | 260×320 | 8.46% | 5.14% |
| theme-toggle | 44×40 | 35.00% | 32.53% |
| to-top | 44×44 | 31.82% | 29.57% |

菜单面板的折射相对尺度只有小按钮的约 1/6。原因是 band 被 `bandMax=22px` 截断、strength 为固定 14px。这直接违反“不同尺寸组件保持视觉比例一致”的期望。

### D3 圆角切向分量存在方向硬切换
【源码】`main.js:376-394`；【数学】

- header 600×42/r=20 的左上角圆弧：θ=240° 时位移角 +40.7°，θ=255° 时 +61.8°，θ=270°（弧/直边交界）突变为 +115.0°；相邻直边像素 +113.6°。跳变主要来自切向分支从“竖直”切到“水平”。
- 方形组件 120×120/r=24：45° 附近 `abs(px)>abs(py)` 切换使角度从 20.6° 跳到 70.4°。
- 根因：角部切向用绝对坐标 `Math.abs(px) > Math.abs(py)` 选择分支，而不是用角部局部坐标 `qx/qy` 或圆弧切向量；宽胶囊中所有角点几乎都满足 `|px|>|py|`，分类失效。
- 影响：可能形成沿圆角接缝的细微“折线/棱”；**未做浏览器像素验证**，标记为数学缺陷而非已观察视觉缺陷。

### D4 高光已有方向性，但缺少光学耦合
【源码】`style.css:226-263`。当前 6 个 CSS 渐变参数实现左上受光/右下背光，深色主题另有取值，已满足“不均匀描边”。问题只是它不随 SDF 法线或设备方向变化，不 Apple 式响应。属于“足够好但非真实”，不是必须修的缺陷。

### D5 生产与原型模型不一致
【源码】`main.js:291,338` vs `prototype/lab.js:331-334,350,364`；【历史】`PHASE25_OPTIMIZATION_REPORT.md:28-33,79`。原型 Phase 2.5 已把剖面改为 smoothstep（C1 连续）、band 20–72、强度 10，并用 ON/OFF 截图验证“边缘圆点位移清晰、中心平整、无撕裂”。生产仍用 V1 pow 剖面与更窄 band。需判断这是有意的移动端/小组件取舍，还是迁移遗漏。

### D6 背景纹理对折射不敏感
【历史】`PHASE25_OPTIMIZATION_REPORT.md:64`：水平色带在边缘法向位移下几乎不变形。当前 `.bg-scene` 主要是大半径渐变与静态颗粒（`style.css:152-170`），缺少能凸显折射的细纹理。这解释了为什么玻璃有时“看起来只是模糊”。新增密集纹理会违反契约（禁密集线路网格），因此不建议为展示折射而改背景。

---

## 4. 五个维度的优化机会

### 4.1 Refraction：折射质量

**现状**：标准圆角矩形 SDF + 中心零位移 + 向内采样 + 角部增益 + 切向“枝条”。【源码】`main.js:325-404`

**数学结论**：
1. SDF 距离公式正确：中心、四边、角部分支与标准 `sdRoundRect` 一致；中心严格零位移已验证。
2. `feDisplacementMap` 映射正确：`scale=strength×2`，通道 127.5 为零，故最大位移恰为 `strength` px。【源码】`main.js:396-399,417`
3. 剖面是幂律窄带，不是基于 Snell 定律的高度场折射；与 kube.io 的中心差分法线 + Snell、React Bits 的 SDF 梯度 + sigmoid 门控相比，物理保真度更低。【参考】§5
4. 跨尺寸比例与圆角切向连续性有明确改进空间（D2/D3）。

**机会**：修 D3（局部、低风险）；评估 D2（中风险，需 A/B）；**不**重写为 Snell 模型（高成本、收益不确定）。

### 4.2 Thickness：玻璃厚度

**现状**：厚度感来自三部分叠加——向内采样产生边缘聚光、CSS 顶部受光/底部遮蔽渐变、分层 inset 阴影。【源码】`style.css:71-73,191-193,247-262`

**判断**：现有方案已经是“位移 + 光影 + 阴影”的组合，不是单靠模糊。Apple 的“变大更厚”依赖实时渲染联动【参考】WWDC；Web 端精确截面模型需要高度场、法线场、厚度参数与更多滤镜节点，违反“不轻易引入新架构”。

**机会**：若修 D1/D2，让大面板也有可辨的边缘弯折，会比新增截面模型更有效。**不建议**引入更精确截面模型。

### 4.3 Rim Lighting：边缘高光

**现状**：`style.css:231-246` 六个参数 + `::before/::after` 方向渐变；深色主题独立取值；文字层 `z-index:1` 始终在上。【源码】

**判断**：已实现方向性、非均匀、非白色 border，符合任务要求与契约禁项。**无需新建法线光源模型**。若要改进，只需在修正 D3 后复查圆角处高光/折射是否仍对齐，以及深色主题 `--edge-*` 值是否仍合适【推测】。

### 4.4 Chromatic Aberration：色散

**现状**：未实现。历史报告仅把它列为 WebGL 复议触发条件，从未试验【历史】`LIQUID_GLASS_TECHNICAL_PLAN.md:16`。

**机会**：React Bits 与 Hyalite 证明 SVG 路径可行（三通道 displacement + feColorMatrix + screen；或 Hyalite 的 `dispersion` 像素常量）。但对本项目：4 个折射实例 × 3 通道 = 至少 12 个 displacement 节点；暖白低对比背景上收益极小；彩虹描边与文字清晰度风险明确；契约还要求保持简洁。**结论：本阶段不值得引入。**

### 4.5 Performance：性能

**现状证据**：
- 4 个 `ResizeObserver`（header、menu、两个按钮）+ 3 个 `matchMedia(TIER_MQ)` 监听，全部 rAF 合并且有幂等守卫【源码】`main.js:440-444,575-581,1014-1023,1108-1120`。
- 位移图尺寸 = 元素 + 2×margin；大元素一次性生成约 60ms，运行时零开销【历史】`PHASE25_OPTIMIZATION_REPORT.md:67`。
- header 重建耗时写入 `header.dataset.sdfRebuildMs`【源码】`main.js:506`，可用于 Phase 1 实测。
- Edge 真浏览器带负载 avg 60fps；Chromium headless 软渲染约 12–15fps，不代表真实设备【历史】`PHASE25_OPTIMIZATION_REPORT.md:54-56`。
- 连调 3 次 setup：filterCount 恒 1、无重复监听、无定时器泄漏【历史】`REPAIR_PHASE_B_CODE_REVIEW.md:90-93`。
- 未发现重复滤镜/重复监听；但 `parseRadiusPx` 在 header 与 button 两处重复实现，`rebuild` 逻辑在 header/menu/button 三处重复，属代码重复而非运行时重复【源码】`main.js:450-454,1062-1066,482-508,978-1013,1081-1107`。

**风险点**：
- `setupNavTextAdapt` 每次滚动帧最多 14 次 `elementsFromPoint` + 14 次栈遍历【源码】`main.js:602-643`；有 rAF 节流，但仍是滚动中的 CPU 成本【推测】。
- 移动端 4 个 `backdrop-filter: blur() url()` 同时存在；历史策略有“合成层预算 ≤4”【历史】`LIQUID_GLASS_TECHNICAL_PLAN.md:72-79`；当前刚好 4 个折射实例，余量很小【推测】。
- iOS Safari 真机全程 BLOCKED，无法对 WebKit 行为作结论【BLOCKED】。

---

## 5. 参考项目技术对比

| 项目 | 折射方法 | 厚度/高光 | 色散 | 性能策略 | 对 WenJaper 的可迁移思想 | 结论 |
|---|---|---|---|---|---|---|
| kube.io《Liquid Glass in the Browser》https://kube.io/blog/liquid-glass-css-svg/ | 表面高度函数 f(d)，中心差分求法线，Snell 定律单次折射；圆形 127 采样后旋转铺满；R/G 编码位移 | 高度 + Bezel/Glass Thickness 参数；specular 随法线与光向夹角，独立图经 feBlend 叠加 | 未涉及 | 尺寸/参数变化需重建整张图，作者称 costly；仅动画 filter scale 可免重建 | “位移来自表面梯度而非硬编码曲线”值得理解；但当前架构不必改成 Snell | 吸收思想，不照搬 |
| React Bits GlassSurface https://reactbits.dev/components/glass-surface | alpha→SDF→精确欧氏距离变换；depth=(√in−√out)/ratio；中心差分生成位移；sigmoid 软门控 | 多层 inset box-shadow + 135° sheen + 150° rim mask xor | SVG：3×feDisplacementMap + feColorMatrix + screen；WebGL：三通道分别采样 | RO 重建；trace 缓存；WebGL rAF + visibilitychange | 证明“SDF 梯度 + 软门控”是主流；色散链结构可参考 | React/WebGL 部分不适用 |
| Liquid Glass Studio https://liquid-glass.iyinchao.cn/ | WebGL2/WebGPU FBO 管线（4 pass：深度 → 模糊 → 合成 → 输出）；`uRefraction`（默认 0.2）+ `uThickness`（0.5）沿 SDF 梯度偏移采样，法线由相邻 SDF 差分得到；平滑区用 `smoothstep(edge0,edge1,dist)`，形状支持 squircle / 圆角 / 双形融合 / 动画形变 | `uLighting`（方向光）、`uDarkEdge`（Fresnel 暗边）、`uEdgeBlur/Shadow/Radius/Strength/Offset` 与 `uTint` 独立；高光是光照模型而非均匀描边 | `uDispersion`（默认 0.008），G 通道不偏、R/B 反向偏 ±dispersion，仅近边缘生效；4 次采样模拟景深 | 依赖 React + Leva + WebGL2/WebGPU；`MAX_SAMPLES=32` 控制成本 | 参数解耦与“色散只出现在边缘、不动中心”的设计思想可参考 | 依赖与渲染栈完全不同，不可迁移 |
| Hyalite https://github.com/VII-Cae/hyalite--liquid-glass | 单文件无 WebGL；每元素 SDF lens map：`d=length(max(q,0))+min(max(q.x,q.y),0)−r`；`h=max(0,1−d/bevel)^slope`；`t=thickness·dh/dd·n̂`；snell/no-fold/更大半径方向场/圆角独立半径/降采样；Chromium `backdrop-filter: url()`，其他 CSS var 回退 | `bevel/thickness/slope/shape/shade/rim/edge/light` 解耦；`shape∈{circle,squircle,lip}` 定义截面；`shade` 读蓝通道；rim 在 filter 内 + CSS inset 锐边（跨引擎可见） | `dispersion`=通道分离像素（默认 1.6），材质常数不随 lens 强度缩放；0 为单 pass 更便宜；三通道分离前先 pin backdrop alpha 防白毛边 | 一几何一 filter；`MAX_MAP_PX=360` + `QZ=4` 降采样；RO 内首帧重建 + ≤90ms 节流；region 用 objectBoundingBox；运行时只换 CSS var 不重建 | “参数解耦 + 边缘 kernel 可单独调 + 真机逐帧查闪烁”最有价值；证实同类原生架构可达高保真 | 不照搬代码；验证本项目参数是否也应解耦 |
| Apple WWDC 2025《Meet Liquid Glass》等 https://developer.apple.com/videos/play/wwdc2025/219/ | Lensing = 实时弯折/塑形/汇聚光，区别于散射；几何驱动 | 光学厚度随形态变化：更大→更深阴影、更强 lensing、更柔散射；高光沿几何并响应运动 | 无公开对应项 | 依赖实时渲染与平台图形栈 | 层级纪律（玻璃只在悬浮控制层、不叠玻璃）、同心圆角、可读性自适应、减弱动态/透明 | 私有渲染栈不可迁移 |

说明：参考项目只用于确认技术方向与边界，未引入任何依赖或代码，也未改变现有架构。

补充证据（只读研究返回）：
- kube.io 源码：https://kube.io/blog/liquid-glass-css-svg/ —— `derivative=(f(d+δ)−f(d−δ))/(2δ)`、`normal={x:−derivative,y:1}`、Snell `n₁sinθ₁=n₂sinθ₂`，圆形半径仅 127 采样（8bit map 约束）；specular angle 默认 −60°，独立图经 `feBlend` 叠加。
- React Bits 源码：https://reactbits.dev/r/GlassSurface-TS-CSS.json —— `distanceGrid` 用 Felzenszwalb 精确欧氏距离变换；`bendShape` 写入 `R=0.5+dx·bend+shift`、`G=0.5+dy·bend+shift`；`settle(x)=1/(1+e^{−1.702x})` 软门控；SVG 色散链为 3×`feDisplacementMap` + `feColorMatrix` + 2×`feBlend screen`。
- Studio 源码入口：https://github.com/iyinchao/liquid-glass-studio —— `LiquidGlass.tsx:193-211` 的 `uRefraction/uThickness/uDispersion` 定义，`LiquidGlass.frag:88-103` 的 SDF 梯度采样，`BevelBlur.frag:52-79` 的 `smoothstep` 边缘 kernel；依赖 React、Leva、WebGL2/WebGPU（package.json）。
- Hyalite 源码：https://github.com/VII-Cae/hyalite--liquid-glass/blob/main/hyalite.js 与 README.zh-CN.md —— 上述公式与默认值均来自其 README/API 表；`cases.html` 自带 32 个渲染回归案例，`demo/run-cases.mjs` 用真实 headless Chromium 跑检查。

---

## 6. 性能风险分析

| 风险 | 等级 | 证据 | 判断 |
|---|---|---|---|
| 位移图生成峰值 | 中 | 【历史】大元素约 60ms；【源码】`dataset.sdfRebuildMs` 记录 | 初始化/尺寸突变一次性成本；rAF 合并已降低频率；Phase 1 调参时必须实测 |
| 4 个 SVG filter + 4 个 backdrop-filter url() | 中 | 【源码】四个 filter ID；【历史】合成层预算 ≤4 | 桌面可接受；移动端余量小【推测】 |
| ResizeObserver 触发频率 | 低-中 | 【源码】4 个 RO 均 rAF 合并；纯视口 resize 尺寸不变会跳过【历史】`REPAIR_PHASE_A_VALIDATION.md:38` | 重复重建风险已受控 |
| 滚动中 `elementsFromPoint` 采样 | 低-中 | 【源码】`main.js:602-643` | 每帧最多 14 次，有 rAF 节流；未实测帧成本【推测】 |
| 重复滤镜/重复监听 | 低 | 【源码】幂等守卫；【历史】连调 3 次 filterCount=1 | 未发现问题 |
| Safari/iOS WebKit 行为 | 高（未知） | 【BLOCKED】v2.1:250-255 真机验证 BLOCKED | 不得用模拟器结论声称真机通过 |
| headless 软渲染帧率 | 低 | 【历史】12–15fps | 不代表真实设备，不能作为优化依据 |

**结论**：性能架构总体干净，没有必须立刻处理的性能缺陷。Phase 1 若改位移场，必须记录 `dataset.sdfRebuildMs` 前后对比，并在真实 Chromium（非 headless）复测。

---

## 7. 桌面端与移动端兼容性分析

| 场景 | 行为 | 证据 |
|---|---|---|
| 桌面 Chromium/Edge | 完整折射：header、菜单（桌面无作用点摘类）、theme-toggle、to-top | 【源码】`main.js:436-438,981-987`；【历史】桌面 1280/1440/1600/1920 回归 |
| 桌面 Firefox | UA 不命中 → blur-only；独立阴影层保证菜单观感 | 【源码】`main.js:437-438,962-963`；【历史】`PHASE25_OPTIMIZATION_REPORT.md:55`、`PHASE26_FIX_REPORT.md:75-77` |
| 桌面 Safari | UA 不命中 → blur-only；无真机验证 | 【BLOCKED】历史全程未测 |
| 移动 Chromium | 折射保留但降档：strength 10、band 12–18、margin 40；触控 min-height 44（工作树未提交 CSS） | 【源码】`main.js:298-304`；`style.css:784-814`（含工作树改动） |
| 移动 Safari/iOS | blur-only；水滴菜单独立阴影层规避 clip-path 阴影泄漏；Dock 状态机用 scroll+rAF 避免 IO 滞后 | 【源码】`main.js:52-99,843-865`；【BLOCKED】真机 BLOCKED |
| 无 `backdrop-filter` | `.no-glass` 实色面板；折射 setup 直接 return | 【源码】`main.js:222-227,428,1042`；`style.css:279-286` |
| Reduced Motion | CSS 全局缩短动画；主题 Dock/磁吸禁用动画 | 【源码】`style.css:832-836`；`main.js:718,880-891` |

**注意**：工作树未提交的 `style.css` 改动让 `theme-toggle` 回归内容驱动尺寸并补 44px 触控高度；线上仍是旧通栏宽度。这将改变按钮 SDF 图的实际 `w/h`，Phase 1 拍照前必须统一基线（本题仅审计，不做修复）。

---

## 8. 优化优先级

| 优先级 | 项目 | 收益 | 成本 | 风险 | 依据 |
|---|---|---|---|---|---|
| P1 | 修正角部切向分支连续性（D3） | 中：消除潜在圆角接缝，保持现有观感 | 低：局部改 `buildSdfMap` | 低-中：需 A/B 确认无回归 | 【数学】 |
| P1 | 统一拍照基线：工作树 CSS 改动与线上/main 对齐后再验收 | 中：避免对错误尺寸做结论 | 低：流程性 | 低 | 【线上】 |
| P2 | 评估大面板 band/strength 归一化（D2） | 中：菜单折射从“几乎不可见”变可辨 | 中：参数分档与多视口 A/B | 中：可能过强、伤可读性 | 【数学】【推测】 |
| P2 | 决定是否把原型 smoothstep/band 20-72 回移到生产（D5） | 中：更连续剖面 | 中：需重跑验收 | 中：背景不同，观感可能过强 | 【源码】【历史】 |
| P3 | 真机 Safari/iOS 验证 | 高（信息价值） | 高：需真实设备 | 低 | 【BLOCKED】 |
| 不做 | 色散 / WebGL / React / 新玻璃组件 / 新材质路径 | 低-负 | 高 | 高 | 【历史】【推测】 |

**不强行制造改动**：Rim Lighting 与 Thickness 的现有实现已经满足“方向性、非白边、透明柔和”的要求；性能链路也没有明确缺陷。Phase 1 只应处理有证据的 D2/D3/D5。

---

## 9. 建议的 Phase 1 设计方案（待人工批准，不在本阶段执行）

### 9.1 目标
在不改变 Layered Liquid Glass 架构、不引入 React/WebGL、不新增玻璃组件、不破坏三级降级的前提下，让现有 4 个折射实例具有更连续、更成比例的边缘光学表现。

### 9.2 范围
- 允许改：`main.js` 中 `buildSdfMap` 的角部切向分支、`REFRACTION` 分档参数（含按组件类型传入 tier 覆盖）。
- 允许改：如 A/B 证明必要，微调 `style.css` 导航/按钮 rim 参数并更新标定注释。
- 不改：SVG filter 结构、4 个 filter ID、`data-sdf-lens` 接口、UA 降级门控、DOM 结构、`.bg-scene`、契约文件。
- 不引入：色散、WebGL/WebGPU、React、新依赖、新玻璃组件、体系外材质路径。

### 9.3 步骤
1. **基线固定**：先决定工作树 3 处 CSS 改动是否成为新基线；统一后在 1280/1440/390/320 四视口 + 浅/深主题拍摄 header/菜单/按钮 ON/OFF 对照。
2. **D3 修正**：把角部切向方向从 `abs(px)>abs(py)` 改为基于角部局部坐标 `qx/qy` 或圆弧切向量 `(-sinθ, cosθ)`，使弧线到直边连续；保持法向与 strength 不变。
3. **D2 评估**：为菜单面板单独传 `bandRatio/bandMax/strength` 覆盖（或按 `min(w,h)` 缩放），目标把大面板位移/min 从约 5% 提升到可辨但低于小按钮；每次只改一个变量。
4. **D5 对照**：用同一背景做 gamma 2.2 与 smoothstep、band 14-22 与 20-72 的 A/B；若观感无提升则保留现状。
5. **验收**：重跑既有 51/51 断言；记录 `dataset.sdfRebuildMs` 前后；Edge/Chromium 真浏览器目检；Firefox blur-only 回归；Safari 标注 BLOCKED；确认文字对比、无彩虹边、无新增 filter/监听。
6. **决策门**：若 A/B 无稳定收益，撤回该子项，只保留文档化结论。

### 9.4 验收标准
- 折射中心仍严格零位移；四边仍有连续位移；圆角无可见折线。
- 大面板折射可辨但不压过文字；浅/深主题均可读；无彩虹描边。
- filter 数量仍为 4；监听器数量不增加；重建耗时不高于当前基线 +20%（`dataset.sdfRebuildMs` 实测）。
- 三级降级链完整；Safari/iOS 不得写成“已验证”。

---

## 10. 每项建议的预期收益 / 实施成本 / 风险

| 建议 | 预期收益 | 实施成本 | 风险 | 结论 |
|---|---|---|---|---|
| 修 D3 角部切向连续 | 中等视觉质量收益，消除潜在接缝 | 低（单函数内约 10 行逻辑） | 低-中：观感变化需目检 | **建议 Phase 1 优先做** |
| 大面板 band/strength 归一化 | 解决跨尺寸比例失衡 | 中（参数覆盖 + 多视口 A/B） | 中：过强会影响可读性/性能 | **建议 Phase 1 先实验后决定** |
| 回移原型 smoothstep/宽带 | 剖面更连续、边缘更柔 | 中 | 中：原型背景与正式站不同 | **A/B 后再定** |
| 微调 rim 光影参数 | 边际收益 | 低 | 低 | **暂不做**；现有已合格 |
| 引入轻微色散 | 理论上更“光学” | 高（12+ 滤镜节点） | 高：彩虹边、文字清晰度、GPU | **不建议** |
| 引入精确截面/Snell 模型 | 物理保真度高 | 高（重写位移场与验证） | 高：架构扩张、收益不确定 | **不建议** |
| 更换 UA 门控为能力检测 | 架构更干净 | 中 | 中：iOS 无真机证据，契约要求保留兜底 | **本阶段不做** |
| 新增玻璃组件 | 视觉丰富度 | 中-高 | 违反“优先优化现有组件” | **不做** |

---

## 11. 结论

1. 当前 WenJaper 已经不是普通 Frosted Glass：`feDisplacementMap` + SDF 位移场确实是背景位移型折射，中心零位移、边缘向内采样，并有方向性高光与三级降级。说“只有模糊”是不准确的。
2. 它与 Apple Liquid Glass 的差距主要在**剖面与比例**：位移过于集中在最外 4px，大面板相对小按钮折射比例约 1/6，圆角切向存在数学硬切换。这些是可验证、局部、低风险可修的点。
3. Rim Lighting 与 Thickness 已有合格近似，不应以“优化”为名重做；色散、WebGL、React、新玻璃组件均不值得在本阶段引入。
4. 性能链路有 rAF 合并、幂等守卫、重建耗时记录和完整降级；未发现重复滤镜/重复监听。移动端与 Safari 真机仍为 BLOCKED，不能声称通过。
5. 本阶段严格只读完成；**报告生成后立即停止，等待人工审阅与批准，不自动进入 Phase 1。**

---

## 附录：关键证据索引

- 基线/线上：`git rev-parse HEAD main origin/main`；curl + diff live vs `git show main:*`，2026-12-01
- 源码：`index.html:16-21,32-48,64-72,88-92,237-238`；`main.js:285-315,325-423,425-582,591-650,956-1121,1123-1134`；`style.css:13-104,141-170,176-307,655-662,687-814,832-836`
- 原型对照：`prototype/lab.js:294-295,331-334,350,364-374`；`PHASE25_OPTIMIZATION_REPORT.md:21-38,50-68,77-83`
- 契约与验收：`design/PROJECT_DESIGN_CONTRACT_v2.1.md:3,36-48,50-88,115-143,199-224,250-255,368-403`；`design/CONTRACT_V2.1_FINAL_PENDING.md:7`；`PHASE0_FINAL_REVIEW.md:130-143,159-163`；`IMPLEMENTATION_PLAN.md:5-10,62-119`
- 参考项目 URL：见 §5
- 隔离数学脚本：`C:\tmp\wenjaper-phase0-live\sdf_analysis.py`（仅临时目录，不属于项目交付物）
