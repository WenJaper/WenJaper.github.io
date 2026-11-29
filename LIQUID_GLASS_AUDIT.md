# LIQUID_GLASS_AUDIT.md — 现有网站全面审查报告

> 项目：WenJasper.github.io — Liquid Glass Design System
> 阶段：第一阶段（只审查，不修改正式网站）
> 审查日期：2026-11-28
> 审查对象：工作区当前状态。基线 commit `e8b2fb9`（Add friend site link）之上有一批**未提交**的液态玻璃预览改动（index.html / style.css / main.js）。正式网站上线的仍是 `e8b2fb9` 之前的纯 MVP。
> 结论先行：**架构保留，材质与动效层重构，不需要引入任何框架或构建工具。**

---

## 一、GitHub 仓库结构

```
WenJasper.github.io/
├── index.html      # 唯一页面（单页站点，~217 行）
├── style.css       # 全部样式（~387 行）
├── main.js         # 全部交互（~169 行）
├── README.md       # 使用说明
├── .gitignore      # 排除 .workbuddy/
└── .workbuddy/     # 本地工作记录（不入库）
```

- 托管方式：GitHub Pages 用户站点（`wenjaper.github.io`），无构建、无 CI，push 即部署。
- 外部依赖：仅 GitHub REST API（资料/仓库数据）与 GitHub 头像，均为渐进增强，失败有静态兜底。

## 二、技术栈评估

| 项 | 现状 | 评估 |
| --- | --- | --- |
| HTML | 单文件、语义化、无框架 | 保留 |
| CSS | 单文件、custom properties 分区、@supports 降级 | 保留架构，材质层重构 |
| JS | 原生 ES2020+、defer、无依赖 | 保留架构，增加交互模块 |
| 构建 | 无 | 保留（Liquid Glass 所需能力全部可在浏览器原生完成） |
| 托管 | GitHub Pages 静态 | 完全兼容，无风险 |

**结论：不需要 React/Vue/Tailwind/GSAP/构建链。** Liquid Glass 的核心能力（backdrop-filter、SVG filter、指针追踪、滚动形变）原生 CSS + 少量 JS 即可覆盖，引入依赖只会增加体积与不可控性（对齐执行规则五："不要为了技术复杂度引入不必要的依赖"）。

## 三、HTML 组织与组件结构

| 组件 | 位置（index.html） | 玻璃化状态 |
| --- | --- | --- |
| 折射滤镜定义 | `.svg-defs` L16-24 | feTurbulence + feDisplacementMap（scale 22，整面噪声位移） |
| 固定背景层 | `.bg-scene` L27-60 | 4 光斑 + 电路走线 SVG，玻璃折射对象 |
| 导航 | `.site-header` L64-78 | glassy，无扫光，overflow 可见 |
| 首屏 | `.hero` L82-126 | hero-copy / avatar / status-card / stats |
| 关于 | `#about` L129-147 | 无玻璃 |
| 技能 | `#skills` L150-167 | 6 个 glassy 卡片 |
| 作品 | `#projects` L170-187 | 备用卡片 glassy；JS 动态卡片带 glassy |
| 联系 | `#contact` L190-203 | 大型 glassy 面板（含友站入口） |
| 页脚 / 回顶 | L206-213 | 回顶按钮 glassy |

**问题**：glassy 直接散落在各业务类上（`class="stats glassy"`），没有独立的组件命名空间；后续做 7 类玻璃组件时需要一层 `g-*` 映射，避免材质参数继续散落。

## 四、CSS 架构

- 分区：tokens(:root) → 背景 → glassy 材质 → 组件 → 响应式（900/768/600px）→ reduced-motion。
- 材质现状：单一 `.glassy`（bg 30% 白 + blur 28 + saturate 2 + 三层 inset 高光），Chromium 叠加 `url(#liquid-refraction)`，无支持时 `.no-glass` 实色。
- **与 iOS 27 规范的差距（逐项）**：
  1. **透明度无分级**：只有一档；规范要求 Clear / Regular / Tinted 三级 + 明暗自适应。❌
  2. **扩散单一**：全站 blur(28px) 一个值；规范要求按组件尺寸与背景复杂度分档，且 >12px 无观感收益只增成本。❌
  3. **折射是"整面噪声位移"**：feTurbulence 噪声对整个背景扭曲——这正是社区复盘里被点名的"拉丝/浑浊"反模式；Apple 观感是**中心不扭、只有边缘带径向弯光**（SDF 位移图）。需重做。❌
  4. **高光是"定时扫光"非"镜面反射"**：`glass-sheen` 是一道按时间扫过的柔光，与指针/触摸位置无关；规范要求 specular 跟随交互位置。❌
  5. **无 Fresnel 边缘**：border 是均质半透明白（读作"描边"而非"受光的边"）；iOS 27 还要求边缘暗化增强分离。❌
  6. **深度一般**：只有一组 `--shadow`；无 z 层级阴影体系。⚠️
  7. **圆角不统一**：18/20/28/999 混用且无语义。⚠️
- 动画清单：bg-hue（**全屏层 hue-rotate，性能反模式**）、blob-pulse（opacity，可合成 ✓）、glass-sheen（**background-position 动画 → 每帧重绘，反模式**）、float（transform ✓）、reveal（transform+opacity ✓）。

## 五、JS 架构

| 模块 | 职责 | 评估 |
| --- | --- | --- |
| `setupNavigation` | 移动菜单、scrollspy（IntersectionObserver） | 保留；选中态需升级为 pill 迁移 |
| `setupScrollEffects` | reveal 入场、回到顶部 | 保留；需支持分层 stagger |
| `setupGlassSupport` | backdrop-filter 检测 + Chromium 判定 → `.svg-refraction` / `.no-glass` | **架构正确，必须保留**——因为 Safari/Firefox 会"接受" `backdrop-filter: url()` 但静默丢弃，`@supports` 无法识别，只能运行时判内核 |
| `loadProfile` / `loadProjects` | GitHub 数据填充 | 保留 |

## 六、性能问题清单（按优先级）

| 级别 | 问题 | 位置 | 影响 | Phase 2 处置 |
| --- | --- | --- | --- | --- |
| P0 | `glass-sheen` 动画 `background-position` | style.css L97-99 | ~12 个元素每帧重绘，无法合成 | 改为独立 overlay 层 + `transform: translateX` 动画（合成器执行） |
| P0 | `bg-hue` 对全屏 fixed 层做 `filter: hue-rotate` | style.css L66-68 | 整个视口大层每帧重新光栅化 | 删除或降级为光斑自身 opacity/transform 呼吸 |
| P0 | blur(28px) saturate(2) 全站统一 | style.css L110-111 | 超过 12px 无观感收益；移动端成本高 | 按组件分档 ≤16px，移动端 ≤12px |
| P1 | 折射滤镜用于全宽面板（contact-card）与导航 | index.html L191 等 | feDisplacementMap 部分路径走 CPU，大面积极贵 | 折射仅限小件（按钮/胶囊/徽章），面板只用 blur |
| P1 | `.reveal`（opacity 动画）是 glass 元素的**祖先**（status-card、btn-ghost 的父级 hero-copy/hero-visual） | index.html L84/108 | opacity<1 的祖先会创建 Backdrop Root，玻璃在入场期间采样不到背景，出现"空玻璃"闪烁 | 玻璃元素自身动画 opacity（安全），祖先链上不得有 opacity 过渡 |
| P2 | 单页玻璃元素总数 ~13 个，视口内同时可见可达 6-8 个 | 全站 | 每个都是独立合成+采样区域 | 建立预算：视口内可见玻璃 ≤6，折射件 ≤2 |

> 另需验证：`.glassy { isolation: isolate }` 与 backdrop root 的关系（isolation 只建层叠上下文，不建 backdrop root，理论安全，Phase 2 以实测确认）。

## 七、兼容性现状

| 能力 | Chrome/Edge | Firefox | Safari/iOS | 现有处置 |
| --- | --- | --- | --- | --- |
| backdrop-filter（blur 等函数） | 76+ ✓ | 103+ ✓ | 9+（-webkit-）/ 18+ 无前缀 ✓ | ✓ 双写前缀 |
| backdrop-filter: url(#svg) | ✓ | ✗（静默丢弃） | ✗（静默丢弃） | ✓ 仅 `.svg-refraction`（UA 判 Chromium）启用，其余走 blur——**架构正确** |
| 动画 backdrop-filter 数值 | 可插值 | 部分不可 | 不可靠 | 未使用（Phase 2 形变需备选方案） |
| prefers-reduced-motion / 无障碍 | ✓ | ✓ | ✓ | ✓ 已处理 |

已知坑（研究确认）：Safari/Firefox 对 `url()` **报告支持但静默丢弃**，且后果不是"退化成模糊"而是整个声明失效——必须保留独立的 blur-only 声明（当前 class 覆盖式写法已满足，重构时不得合并为一条声明链）。

## 八、三分类清单

**直接保留（不动）**
- 零依赖静态架构、单页结构、GitHub Pages 部署方式
- 语义化 HTML 骨架、无障碍基础（skip-link / aria / focus-visible）
- GitHub 数据加载与静态兜底、友站入口、移动菜单逻辑
- `@supports` + 运行时内核判定的降级骨架、reduced-motion 处理
- reveal / 回到顶部 / blob-pulse 等可合成动画

**重构（保留意图，替换实现）**
- 折射滤镜：整面噪声位移 → SDF 边缘带位移图（中心不扭）
- 扫光：background-position 动画 → transform 驱动的镜面高光系统（指针/触摸跟随）
- bg-hue 全屏滤镜 → 合成器友好的氛围动画
- glassy 单一材质 → Clear/Regular/Tinted 三级 token 体系
- `.reveal` 与玻璃的祖先关系 → 玻璃专属入场（光学变化）

**直接升级（在现有基础上加）**
- 透明度明暗自适应（light-dark / prefers-color-scheme）
- Fresnel 边缘（非对称 inset 高光 + 渐变描边环 + 内侧暗缘）
- 深度 z0-z4 阴影体系、圆角语义阶梯
- 导航收缩/形变、选中 pill 迁移、按钮磁吸与按压物理反馈
- 7 类玻璃组件与统一 Design Tokens（`g-*` 命名空间）

## 九、风险与回滚状态

- 当前工作区有未提交改动；**Phase 2 动工前应先做一个快照 commit 作为回滚点**（对齐执行规则七）。是否提交由用户指令决定，本阶段未做任何 git 操作。
- 站点部署无风险：本阶段未修改 index.html / style.css / main.js。
- iOS 27 对 Liquid Glass 的官方修正（背景扩散增强、边缘暗化、高光增亮、透明度无级调节、深色自动降透明度）与本设计系统的方向完全一致，详见 DESIGN_SYSTEM 文档。
