# LIQUID_GLASS_TECHNICAL_PLAN.md — 技术路线与实施方案

> 对应任务书第五、六章。回答"当前网站适合怎样的 Liquid Glass 架构 / 哪些效果用什么技术 / 移动端如何流畅 / 背景映射与折射与镜面高光如何真正实现"。
> 状态：第一阶段技术路线（未实施）。Phase 2 按本文档制作独立原型，验证通过后才合并。

---

## 0. 核心结论（先答七问）

| 问题 | 结论 |
| --- | --- |
| 当前网站适合怎样的架构？ | **保持零依赖静态栈**（HTML+CSS+原生JS，GitHub Pages 直发）。做一层 `g-*` 组件命名空间 + tokens 重构，不引框架、不引构建链。现有 `@supports` + 运行时内核判定（`.svg-refraction`/`.no-glass`）的降级骨架被证实是正确路线，予以保留并扩展。 |
| 哪些可以用 CSS？ | 三级透明材质、扩散分档、全部静态高光/菲涅尔边缘、深度阴影、圆角体系、hover 上浮、按压 `:active`、reveal 过渡、blob 呼吸、滚动方向形变的**状态样式**（触发用 JS）。 |
| 哪些必须 SVG Filter？ | **真折射**：`backdrop-filter: url(#sdf-lens)` + SDF 边缘带位移图（feImage + feDisplacementMap，`primitiveUnits="objectBoundingBox"` 使参数随元素尺寸自适应）。这是唯一能让"背景真的被弯曲"的浏览器原生手段。 |
| 哪些必须 JavaScript？ | 指针/触摸追踪（镜面高光 `--spec-*` 与磁吸）、滚动方向检测（导航形变）、选中态 pill 的几何测量与迁移（FLIP）、玻璃入场时序编排、能力检测与材质降档、resize 时位移图重生成（若用像素口径）。 |
| 哪些值得 WebGL？ | **当前阶段不值得**。SVG 位移已满足"边缘弯光 + 高光 + 扩散"。仅当出现以下需求才复议：色散（RGB 分离）、实时环境反射、单视口 >30 个动态玻璃面、3D 玻璃。代价：全手写渲染管线、可访问性独立实现、移动端 GPU 风险（研究确认 WebGL 版全浏览器通行但复杂度高一个量级）。 |
| 移动端如何保持流畅？ | 材质降档（blur ≤12px、saturate 1.4、Clear→Regular）、折射件减半或禁用、镜面高光改触摸点驱动且只保留 1 个跟随元素、禁止全屏 filter 动画、合成层预算制（见第 5 节）。 |
| 背景映射 / 动态折射 / 镜面高光如何真正实现？ | 见第 3 节三个专案。一句话版：背景映射靠"fixed 背景层 + backdrop-filter 采样"；真折射靠"Chromium 专属 `url(#sdf-lens)` 覆盖类 + blur-only 基类"双声明结构；镜面高光靠"rAF 合并的指针事件 → `transform` 驱动的光点 overlay"，不用 background-position 动画。 |

## 1. 架构决策记录（ADR 摘要）

- **ADR-1 不引入 GSAP/Motion**：所需动效均为 CSS transition/animation + 少量 rAF 可覆盖；引库增加 ~50KB 且与本站"push 即上线"的部署模式冲突。
- **ADR-2 不引入 WebGL（v1）**：见上表。复议条件写死，防止范围蔓延。
- **ADR-3 文件组织保持三文件**：`style.css` 内部重构为注释分区（tokens / materials / motion / components / responsive），`main.js` 增加 `glass/pointer/scroll` 模块分区；暂不拆多文件（无构建、HTTP/2 下收益有限、便于整体审查）。若 Phase 3 后 CSS 超 1200 行再拆 `assets/css/`。
- **ADR-4 折射双声明结构不可破坏**：基类 = blur-only 完整声明；`.svg-refraction` 类 = `url(#lens) blur() saturate()` 链。Safari/Firefox 会"支持"url() 但静默丢弃，且丢弃后整条声明无效（不是退化成 blur）——研究已证实，`@supports` 不可依赖。
- **ADR-5 动效只改合成属性**：transform / opacity / clip-path；**禁止**动画 background-position、filter、width/height/top/left。导航形变例外条款见 MOTION_SPEC C-1（用双图层交叉淡化的替代实现）。

## 2. 能力实现矩阵

| 效果 | 技术 | 兼容 | 降级 |
| --- | --- | --- | --- |
| 三级透明材质 | CSS custom properties + class | 全量 | `no-glass` 实色 |
| 背景扩散 | backdrop-filter blur/saturate | 全现代浏览器 | 实色 |
| 边缘带真折射 | backdrop-filter url(#sdf-lens) | **仅 Chromium** | blur-only 基类自动生效 |
| 静态四层高光 | inset box-shadow | 全量 | — |
| 动态镜面高光 | rAF 指针/触摸 → transform 光点 overlay | 全量 | 无指针设备不启用 |
| Fresnel 边缘 | mask-composite 渐变环 + 暗化内缘 | 全量（-webkit-mask-composite 兜底） | 退化为单色描边 |
| 深度阴影 | box-shadow | 全量 | — |
| 进入编排 | CSS animation + `.is-live` 时序类（JS 首帧添加） | 全量 | reduced-motion 直呈 |
| 导航形变 | class 切换 + transition（height/padding/background/blur） | blur 插值 Chromium ✓ / Safari 不可靠 | Safari 只过渡 background/shadow，blur 瞬切 |
| 选中 pill 迁移 | JS 测量 + transform FLIP | 全量 | 无 JS 时退化为文字色 active |
| 磁吸/按压 | pointer events + transform | 全量 | 触屏用按压反馈替代 |
| 背景轻微视差 | 单层 transform 随滚动（rAF+passive） | 全量 | reduced-motion 关闭；**默认幅度 ≤4%，可关**（用户此前明确撤过零部件视差，此项 Phase 2 前需确认） |

## 3. 三个专案实现方案

### 3.1 背景映射（Background Mapping）

- 背景层保持 `position: fixed; z-index:-2`（现 `.bg-scene`），玻璃靠 `backdrop-filter` 天然采样其内容——这是"背景映射"的正确实现，**不需要** JS 复制背景。
- 关键约束（Backdrop Root）：玻璃元素的**祖先链**上不得出现 `opacity<1`、`filter≠none`、`will-change: opacity/filter`——否则 backdrop 采样会在该祖先截断，玻璃采样到透明。当前 `.reveal` 恰好违反（hero-copy/hero-visual 是 status-card/btn-ghost 的祖先）→ Phase 2 重排：reveal 只加在玻璃元素自身，或玻璃父级 reveal 只用 transform。
- 背景复杂度分级：给 `body[data-bg-busy]` 标记走线可见密度，CSS 据此把玻璃 tint 升档（对应 DESIGN_SYSTEM 第 3 节）。

### 3.2 动态折射（Refraction）

- 位移图生成：**构建期静态生成**（Node 脚本一次性产出 2-3 张 PNG data-URI：胶囊、16:10 卡、4:3 面板），运行时零生成成本；`feImage preserveAspectRatio="none"` 拉伸到元素框——边缘带厚度随长宽比略有变化，可接受并记录。
- 滤镜结构：`feImage(map) → feDisplacementMap(in=SourceGraphic, scale=0.45, primitiveUnits=objectBoundingBox) → feGaussianBlur(0.6)`；位移方向 = SDF 法线向外（中心 k=1 原样取样，边缘带向外挤）。
- 运行时动态：滚动/入场时对 `scale` 做插值（Chromium 支持 filter 数值动画）形成"光学呼吸"；不支持环境瞬切。
- 尺寸变化：ResizeObserver 监听折射件，超阈值时切换预生成档位图（不逐帧重生成）。

### 3.3 镜面高光（Specular）

- 每个玻璃组件内一个 `.g-spec` overlay（绝对定位、`will-change: transform`、`pointer-events:none`）。
- 全局单例指针状态机：`pointermove/touchmove`（passive）→ rAF 内一次性更新所有可见 `.g-spec` 的 `transform: translate3d(x,y,0)` 与 `opacity`（按到组件边缘距离衰减）。
- 组件矩形缓存：scroll/resize 时批量重算，禁止每帧 `getBoundingClientRect`。
- 亮度按环境：`:root[data-theme=dark]` / 深色 section 内 `--g-spec-color` ×0.6。
- 离开玻璃：opacity → 0（180ms exit easing），平滑恢复。

## 4. 性能预算与 GPU 规则

| 预算项 | 上限 |
| --- | --- |
| 视口内同时可见 backdrop-filter 元素 | ≤6（桌面）/ ≤4（移动） |
| 单元素 blur | ≤16px（桌面）/ ≤12px（移动） |
| 折射件（url 滤镜） | 每视口 ≤2，单件面积 ≤ 140×56px |
| 每帧 JS | < 2ms（指针/滚动合并到单 rAF） |
| 动画属性 | 仅 transform / opacity / clip-path |
| 持续运行动画 | 光斑呼吸(4)、镜面光(0-1)、扫光(移除) |

规则：`will-change` 只加在 `.g-spec` 与导航形变层，且离开视口后移除；禁止 `setInterval` 驱动任何视觉；动画类效果必须能在 DevTools Performance 里看到"合成器线程执行"。现有 P0/P1 问题（AUDIT 第六节）在 Phase 2 一并修复。

## 5. 兼容性/降级矩阵（目标态）

| 环境 | 材质 | 折射 | 镜面 | 形变 |
| --- | --- | --- | --- | --- |
| Chromium 桌面 | 全三级 | ✓ | ✓ 指针 | ✓ |
| Safari 桌面 / 全部 iOS（WebKit） | 全三级（blur-only） | ✗（自动跳过） | ✓ | 形变过渡部分退化（blur 瞬切） |
| Firefox 桌面 | 全三级（blur-only） | ✗ | ✓ | ✓ |
| 低端移动（deviceMemory ≤4 或核数 ≤4） | Tinted 强制，blur 1 档 | ✗ | 单点触摸高光 | 简化 |
| no-glass / reduce-transparency | 实色 | ✗ | ✗ | 仅透明度 |

判定逻辑：沿用 `setupGlassSupport`，增加 `matchMedia('(prefers-reduced-transparency)')`、`navigator.deviceMemory`、`pointer: coarse` 三项，输出统一能力对象 `glassCaps`，CSS 由 `data-glass="clear|blur|solid"` 驱动。

## 6. 原型 → 合并流程（对齐执行规则二/三/四）

1. `prototype/liquid-glass-lab.html`：独立页面，包含材质三档、折射按钮、镜面卡、导航形变四组试验，零耦合。
2. 用户逐项验收 → 记录实测参数回写 tokens。
3. 合并按组件逐个进行（每组件一个 commit，可单独回滚），全程不破坏 GitHub Pages（根目录 index.html 始终可用）。

## 7. 回滚与验证承诺

- 动工前：对当前未提交状态做快照 commit（待用户指令），此后每个组件一个 commit。
- Phase 6 交付口径：每个动态效果附"代码位置 + 操作步骤 + 截图 + 录屏 + 已知问题"，截图仅作静态佐证、录屏为准（对齐任务书第八章）。
- 质量评分按第七章七维度自评，低于 85 不宣布完成；浏览器能力导致无法实现的效果（如 iOS 全系真折射）如实标注，不用静态模拟冒充。
