# SITE_ARCHITECTURE_AUDIT.md — WenJaper 现状架构审计（Phase 0）

审计基准：本地 HEAD = 远端 main = `8fa8049`（2026-11-30 审计，工作区干净）。
审计方式：只读源码分析，未修改任何正式站文件，未执行 Git 写操作。

**事实等级标注（四级）**：
- ✅ 已确认：直接来自源码 / 仓库 / Git / 实际测试（含线上 HTTP 实测）证据
- 🔶 推断：基于源码行为的合理推断，未实测
- ⚠️ 未验证：需要在后续阶段实测确认
- ⛔ BLOCKED：当前环境或设备缺少必要验证条件（如无 iPhone 真机），不得以桌面模拟代替

**现状与目标行为的区分纪律**：本文件 §1 记录的折射门控、参数与行为均为**当前源码事实**；C1/C2/C3 裁决后的目标态见各处"C2/C3 裁决下的目标"标注与 `DESIGN_SYSTEM_SPEC.md` §1.3——**目标行为尚未实施**，不得把目标态当作现有源码已实现。

---

## 1. 当前网站结构与技术栈

### 1.1 技术栈（✅ 已确认）

| 项 | 现状 |
|---|---|
| 架构 | **单页站**：`index.html`（211 行）+ 5 个锚点区块 |
| 代码 | 纯原生 HTML/CSS/JS，**零依赖、零构建**（无 package.json） |
| 脚本 | 仅 `main.js`（1059 行），`defer` 加载，传统 script（非 ES module） |
| 样式 | 仅 `style.css`（696 行），CSS 自定义属性集中 `:root` |
| 字体 | 系统字体栈 `system-ui / PingFang SC / Microsoft YaHei`，**无外部字体** |
| 图标/图像 | 全部内联 SVG（背景电路 + 社交图标）+ data-URI favicon，**正式站当前无独立图片资产**（prototype/ 内另有 290 张实验截图 PNG，属仓库资产而非站点资产，见 D1 盘点） |
| 外部请求 | 仅 GitHub REST API（用户信息 + 公开仓库列表，驱动作品区块） |
| 部署 | GitHub Pages **用户站**（wenjaper.github.io），main 分支根目录直出 |

### 1.2 页面结构（✅ index.html 实测）

```
#home   首屏（hero：介绍 + 状态卡 + 主题控件 + 统计）
#about  01/关于（纯文案）
#skills 02/技能（6 项静态列表）
#projects 03/作品（GitHub API 自动加载，失败回退 1 张静态卡）
#contact 04/联系（GitHub 链接 + 友站）
```

导航：5 项锚点链接（首页/关于/技能/作品/联系我），移动端汉堡 + 玻璃面板。

### 1.3 main.js 模块清单（✅ 行号实测）

| 模块 | 行号 | 职责 | 多页复用价值 |
|---|---|---|---|
| GitHub API 加载 | 14–43 | 拉取用户/仓库渲染作品卡，escapeHtml 防注入 | 仅 Projects 页需要 |
| `setupNavigation` | 44–190 | 汉堡/水滴菜单、面板 body 迁移（backdrop root 修复）、独立阴影层、断点迁移复位 | **高，核心复用** |
| `setupScrollEffects` | 191–219 | reveal 入场（IO threshold 0.12）、to-top 显隐、年份 | **高** |
| `setupGlassSupport` | 222–227 | backdrop-filter 能力检测 → `.no-glass` 降级 | **高** |
| `setupThemeToggle` | 230–279 | 主题切换、localStorage、系统偏好跟随、theme-color meta | **高** |
| `REFRACTION` 常量 | 282–302 | SDF 参数（strength 14 / band 30 / γ 2.2 / 切向枝条 0.50/3.8） | **高** |
| `buildSdfMap` | 304–384 | 位移图生成（SDF 位移场 + 切向分量，模块级） | **高** |
| `createSdfFilter` | 385–402 | SVG 滤镜节点工厂（模块级，4 处复用） | **高** |
| `setupHeaderRefraction` | 403–561 | 导航 SDF 折射（含文字自适应 tint 联动）；420–422 行有 `768px / pointer:coarse` 关断——**依 C3 裁决待重审** | **高** |
| `setupNavTextAdapt` | 562–623 | 导航下文字密度采样 → tint 自适应（rAF 节流） | **高** |
| `setupNavCondense` | 625–689 | 导航收缩（`NAV_CONDENSE_ENABLED=false`，**死代码**） | 待裁决 |
| `setupThemeDock` | 690–856 | 主题控件滚动吸附（状态机 + 水滴动画 + 占位防跳变）。**✅ Dock 映射实测（HEAD 8fa8049）**：Dock **非独立 DOM** = `.theme-control` 容器的吸附态（`.docked`/`.docked-compact`/`.settled`，style.css:399–413）；玻璃材质在按钮层 `.theme-toggle.glassy`（index.html:107）；SDF `#sdf-lens-theme` 挂按钮（main.js:997）；dock 状态切换为纯位移、按钮尺寸不变 → 滤镜不因 dock 状态重建（🔶 推断，基于 RO 尺寸观察机制）。C2 裁决清单中"主题切换控件、Dock"对应同一节点体系，启用决策一次作出 | **高** |
| `setupMagneticButtons` | 857–934 | 磁吸 + 按压物理 + 涟漪（4 类按钮） | **高** |
| `setupMenuRefraction` | 935–985 | 菜单面板 SDF 滤镜（含移动端面板迁移联动） | **高** |
| `setupButtonRefraction` | 986–1059 | 主题/回顶按钮级 SDF 折射；993–994 行有 `768px / pointer:coarse` 关断（仅桌面 Chromium）——**依 C3 裁决待重审** | 中 |

### 1.4 style.css 章节结构（✅ 行号实测）

`:root` tokens（10–39）→ 深色 tokens（42–57）→ 基础/reset（59–90）→ 折射挂载（92）→
背景场景（95–106）→ `.glassy` 材质链（108–130）→ 导航玻璃参数（131+）→ 边缘光影（146）→
导航胶囊（207）→ 磁吸按钮（279）→ 首屏（305）→ 主题控件吸附（392）→ 通用区块（442）→
响应式（578）。

断点清单（✅）：`900px`（导航移动化 + dock compact）、`768px + pointer:coarse`（header/按钮折射关断——**现状事实，依 C3 裁决"不允许仅因移动端统一关闭"待 Phase 1 重审**）、
`600px`、`hover:none`、`prefers-reduced-motion`。

### 1.5 Liquid Glass 实现盘点（✅ 源码确认）

- **降级链**：backdrop-filter 支持 → 玻璃；不支持 → `.no-glass` 实色；Chromium 额外 SDF 折射。
- **SDF 折射消费者 ×4**：导航 `#sdf-lens`、菜单面板 `#sdf-lens-menu`、主题按钮 `#sdf-lens-theme`、回顶 `#sdf-lens-totop`。位移图按元素真实尺寸/圆角动态生成。
- **关键修复沉淀**（多页化必须保留的知识）：
  - 面板在 header 内会因祖先 backdrop-filter 形成 backdrop root，后代玻璃失效 → 移动端面板搬 body（main.js:44–70）
  - box-shadow 不被 clip-path 裁剪（iOS 类引擎）→ 水滴动画配独立兄弟阴影层
  - `:root` 的 `--glass-bg` 提前解析 var()，子元素覆写 `--glass-tint` 无效 → 按钮 tint 需显式 background
  - reveal 入场对含玻璃容器用纯位移变体 `reveal-solid`（祖先 opacity<1 截断 backdrop 采样）
- **动效资产**：水滴缓动 `--ease-droplet`、磁吸 lerp、按压 spring、涟漪自清理、dock 状态机（IN_PLACE/DOCKING/DOCKED/UNDOCKING）。

---

## 2. 既有设计文档与契约状态（✅ 仓库实测）

根目录现有 **28 份 Markdown**（22 份已提交 + 6 份 Phase 0 文档未提交：本审计 / SPEC / PLAN / PHASE0_FINAL_REVIEW / `D1_ASSET_INVENTORY.md` / 契约 v2.0 草案；Git 跟踪 MD 总计 25 份 = 根级 22 + `.learnings/LEARNINGS.md` + prototype/ 2 份）。其中治理性文档：

- `PROJECT_DESIGN_CONTRACT.md` v1.0（2026-11-29）：**现行设计契约**（v2.0 草案批准生效前仍为现行版本），含变更流程（须用户确认才能修订）
- `PROJECT_DESIGN_CONTRACT_v2.0_DRAFT.md`：v2.0 草案，**DRAFT / 待用户审阅 / 尚未生效**（记录 C1/C2/C3/D1 裁决）
- `LIQUID_GLASS_DESIGN_SYSTEM.md`：已含三级材质与 token 总表规划
- 其余为各轮实验/修复报告（documentation debt，约 19 份）

### ⚡ 契约与新任务书的冲突点（C1/C2/C3 均已裁决 2026-11-30，待契约 v2.0 批准后正式生效）

| # | 契约条款 | 新任务书方向 | 裁决结果（2026-11-30） |
|---|---|---|---|
| C1 | §3 背景体系必须保留（渐变+电路是折射取样对象） | 背景改为 **Minimal Gradient + Abstract Spatial Design** | ✅ **已裁决**：移除密集电路线路；保留渐变基底；暖白/象牙白/雾灰 + 石墨黑/深灰蓝；允许静态颗粒/柔和空间光影/极简抽象几何；禁 Siri Wave、feTurbulence、漂浮 blob 动画、sheen 扫光、卡通插画、密集线路网格、发光科技符号。**新背景必须重标定 SDF 取样，不得沿用旧参数**。目标态详见 SPEC §4 |
| C2 | §2 导航是**全站唯一**折射组件 | L1 Strong Glass 允许「细腻折射」 | ✅ **已裁决**：SDF 折射允许范围扩大到**整个 L1 功能层**（导航胶囊/移动菜单面板/主题切换控件/Dock/回到顶部按钮/未来浮动工具栏）；**允许 ≠ 强制**，逐组件按尺寸/视觉收益/背景采样效果/性能/可读性决定是否启用；不启用的 L1 组件仍遵守统一 Liquid Glass 规范；**L2/L3 不使用**，折射不得扩大到内容主体。目标态详见 SPEC §1.3。旧规则"导航是全站唯一折射组件"废止 |
| C3 | 移动端（≤768px）关折射、blur 12px | 未明确放宽 | ✅ **已裁决（2026-11-30）**：移动端保留 SDF 折射，响应式参数 + 能力降级。详见 §2.1 |
| C4 | §4 Siri Wave / feTurbulence / blob / sheen 永久移除 | 背景方向要求颗粒、光影、空间深度 | ✅ 无冲突：C1 裁决重申全部禁项；静态颗粒（预渲染位图）与柔和静态光影被明确允许 |

> 契约自带修订流程：四项裁决已写入 `PROJECT_DESIGN_CONTRACT_v2.0_DRAFT.md`（DRAFT 未生效），经用户批准后 v2.0 正式生效、v1.0 保留存档。

### 2.1 C3 裁决记录与依赖审查（2026-11-30）

**裁决原文（新原则）**：

> 移动端保留 SDF 折射，采用响应式参数与设备能力降级。移动端不是折射关闭区域，而是需要单独校准的折射实现环境。

要点：桌面端与移动端均保留 SDF 折射能力，允许按视口和设备能力采用不同参数；**不允许仅因设备是移动端就统一关闭折射**；性能优化针对实际瓶颈（滤镜重建频率、尺寸观察、重复计算、动画更新），而非取消折射；无 iPhone 真机证据的验证项标 BLOCKED。

**依裁决要求 #3 完成的依赖审查（✅ 源码实测，main.js:935–979）**：

| 依赖点 | 现状 | 结论 |
|---|---|---|
| 引擎门（939–941） | UA 嗅探 Chromium（排除 Firefox/FxiOS），**无视口/pointer 关断** | 菜单折射现状即"移动端菜单打开时使用折射路径"，与新裁决方向一致；iOS Chrome(CriOS)/Safari 正确走 blur-only |
| 参数耦合（947） | scale 用全局 `REFRACTION.strength`（14），无视口分档 | 裁决要求 #4（移动端单独调强度/边缘宽/模糊/饱和/高光）需新增视口分档参数（Phase 1 工作项） |
| 尺寸链（953–977） | ResizeObserver 观察面板，尺寸去重（958 行）后重建位移图；移动端面板几何由 `positionPanel` 内联驱动，断点迁移/旋转 → 尺寸变 → RO → rebuild，链条闭环 | 机制健壮；`buildSdfMap` 为 O((w+2m)×(h+2m)) 像素循环 + PNG 编码，面板尺寸下毫秒级 |
| 清理路径 | 断点迁回桌面时滤镜节点与 RO 保留；但 `.menu-refraction` 规则仅在 `@media (max-width:900px)` 内，桌面类残留**无样式效果** | 无害残留，Phase 1 可顺手清理（迁移时摘类/断连 RO）或明确接受 |
| 性能点（裁决 #8） | rebuild 已有尺寸去重，但旋转/地址栏伸缩时可能连续 2–3 次重建 | 优化候选：RO 回调 rAF 合并（每帧至多一次 rebuild），Phase 1 实施 |
| 与 header/按钮折射差异 | header（420–422）与按钮（993–994）均有 768px/coarse 关断 | **依 C3+C2 裁决（均已落定）必须重审**：凡已启用折射的 L1 组件，不得仅因移动端断点统一关闭；Phase 1 为每个在册组件落移动端参数分档，或对确需关闭的组件提供替代验证（裁决 #6）。组件集合按 C2：L1 全部允许折射，逐组件决定启用 |
| 能力检测方式（939–941 / 991–992） | UA 嗅探（`Chrome|Chromium|Edg/` 正则）断言 SVG 滤镜支持 | ⚠️ 脆弱且违反「按实际能力判定」原则：替换执行顺序固定——①设计候选能力检测方案 → ②真实浏览器验证 → ③确认可靠后才替换；**验证前保留现有 UA 逻辑，不得先删旧逻辑再假设新方案可靠**；iOS Safari/移动 Chromium 的 SVG-in-backdrop 实际能力**无真机证据（BLOCKED）** |

**验证纪律（裁决 #9/#10）**：后续所有折射验证结果必须区分桌面 Chromium / 移动 Chromium（仿真）/ iOS Safari（真机）三列；无 iPhone 真机证据的项目一律标 BLOCKED。

**四维区分纪律（本轮新增）**：折射相关判定必须区分四个独立维度，不得合并为单一"移动端"判断——
① **视口尺寸**（900px/768px/600px 断点）② **Pointer 类型**（fine/coarse）③ **浏览器滤镜能力**（backdrop-filter、SVG filter-in-backdrop，按能力检测）④ **实际设备性能**（帧率实测，不按设备名假设）。参数分档可按 ①② 组合，降级只按 ③，帧率优化按 ④。

**C3 专项测试矩阵（本轮扩充，Phase 1/5 执行）**：320/375/390/430 四视口 ×
横竖屏切换 × iOS 动态地址栏（视口高度突变）× DPR 变化（跨屏拖动/缩放）×
快速开关菜单 × 主题切换（展开/收起态）× 展开状态页面滚动 × 快速滚动急停。

---

## 3. 六个模块的路由与目录建议

部署环境是 **GitHub Pages 用户站（根域名）**。事实等级区分：
- **根绝对路径 `/...` 行为 ✅ 已确认**：用户站根域名直出，绝对路径可靠；本地 `python -m http.server` 从仓库根起服务行为一致；
- **目录式路由（`/projects/` → projects/index.html）🔶 推断可用，未实测**——静态文件直出的推断，深链/刷新/资源路径解析**待 Phase 2 首次多页部署验证**，此前不得按"已确认"对待。

### 推荐方案：目录式路由

```
/                      Home        index.html
/projects/             Projects    projects/index.html
/thoughts/             Thoughts    thoughts/index.html
/playground/           Playground  playground/index.html
/now/                  Now         now/index.html
/collection/           Collection  collection/index.html
/toolbox/              Toolbox     toolbox/index.html
/projects/<slug>/      项目详情（详情模板，Phase 2 逐个补）
/thoughts/<slug>/      文章详情
```

理由：
- URL 简洁（Editorial 气质的直接体现），`/projects/` 优于 `projects.html`
- 每页目录可就近放页面专属资产，共享样式/脚本仍在根
- 🔶 推断：Pages 对目录式无额外配置需求（静态文件直出）

**路径约定（跨文件一致性检查项 #1/#2）**：
- 共享资产用**根绝对路径**（`/style.css`、`/main.js`、`/assets/...`）：用户站根域名下可靠（✅ Pages 行为），本地 `python -m http.server` 从仓库根起服务也一致；
- ⚠️ 代价：`file://` 直接双击打开 HTML 会失效——本地预览必须走 HTTP 服务（现行工作流已是如此）；
- 页面专属样式/脚本放各页目录内，用**相对路径**（`page.css`），避免深链耦合。

### 资产目录建议（新增）

```
/assets/vendor/ three.js ESM 本地化（Phase 3，不依赖运行时 CDN）
/assets/models/ GLB 模型（Phase 3）
/assets/media/  项目截图等真实内容图片 + 预生成噪点贴图（用户后续提供）
```

> CSS/JS 目录：**Phase 1 保持单一 style.css / main.js（根目录）**；
> Phase 2 多页化完成后按真实维护复杂度再评估是否引入 `/assets/css|js/` 拆分
>（与 `IMPLEMENTATION_PLAN.md` Phase 1.6 决策一致，不以预计行数为依据）。

备选平铺方案（`projects.html` 等）：改造成本更低，但 7+2 详情页平铺后根目录拥挤、URL 不分层，**不推荐**。

---

## 4. 现有组件复用清单

### 4.1 原样保留（已验证稳定，8 轮迭代沉淀）

| 组件 | 证据 |
|---|---|
| 导航胶囊玻璃 + SDF 折射 + 文字自适应 | 回归 19/19 PASS |
| 移动菜单（水滴铺张 + 独立阴影层 + body 迁移） | Round 6/8 验证 |
| 主题切换（localStorage + 系统偏好 + aria） | 现役 |
| 主题控件水滴吸附 dock（状态机 + 占位防跳变） | Round 7/8 重写后 PASS |
| 磁吸/按压/涟漪按钮体系 | Round 5 移植 |
| 玻璃降级链（@supports + .no-glass） | 现役 |
| reveal 入场 + reveal-solid 变体 | 现役 |
| skip-link / focus-visible / reduced-motion 全局处理 | 现役 |

### 4.2 参数级调整后复用

| 项 | 调整 | 原因 |
|---|---|---|
| 背景电路 SVG | **替换**为新背景体系 | 任务书明确方向变更（C1） |
| `--nav-blur: 3px` 等导航参数 | 视新背景重调 | 折射取样对象变了，参数需重新标定 |
| GitHub API 项目加载 | 迁至 Projects 页 | 单页锚点 → 独立页 |
| `.stats` 统计区 | 迁至 Home（或 Projects 顶） | 内容重组 |

### 4.3 待处置（裁决后仍需 Phase 1 落实）

| 项 | 问题 |
|---|---|
| `setupNavCondense`（1059 行中约 65 行） | 当前 `NAV_CONDENSE_ENABLED=false`，功能处于**禁用状态**。Phase 1 可评估是否删除，但**不得直接按死代码处理**——删除前必须完成 `IMPLEMENTATION_PLAN.md` §1.7 规定的四项依赖核验：①函数调用关系；②监听器、状态变量及 CSS 依赖；③与导航 condense、Dock、滚动状态机的耦合；④前三项均确认无依赖后才允许删除；**任何一项存疑则保留并记录，不得为清理代码而扩大修改范围** |
| 按钮级折射（#sdf-lens-theme/totop） | **C2 已裁决**：属 L1 允许范围，但允许 ≠ 强制——Phase 1 按视觉收益/背景采样效果/性能数据逐组件决定保留或调整，不得默认关闭 |
| 根目录历史报告 MD（约 19 份） | 文档噪声，但**迁移至 `docs/history/` 未获用户授权，非 Phase 1 默认动作**——现状保持，待用户裁决后另行处理 |

### 4.4 需要新增的组件（✅ 基于任务书差距分析）

| 组件 | 层级 | 说明 |
|---|---|---|
| 页面骨架模板（7 页共用 head/nav/footer） | — | 无构建环境用复制+约定（见 Plan §Phase 2） |
| 文章列表/详情模板 | L3 | Thoughts 正文排版（阅读宽度 ~68ch） |
| 项目详情模板 | L3 | 简介/目标/技术/截图/过程/成果/更新记录 |
| 标签/筛选器（L2 Light Glass） | L2 | Thoughts 分类、Collection 标签 |
| 卡片体系（L3 Solid Surface） | L3 | 现 project-card 迁移扩展 |
| 空状态组件 | — | 任务书红线：无内容必须显式空状态 |
| 3D 舞台组件 | — | canvas 容器 + 滚动映射 + 降级 poster（Phase 3） |
| 404 页 | — | Pages 自定义 404.html（现在没有，✅ 实测） |

---

## 5. 技术债务与已知风险

### 高优先

| # | 债务/风险 | 等级 | 说明 |
|---|---|---|---|
| D1 | **prototype/screenshots 73MB + recordings 31MB 已进 Git 仓库**（.git 97MB） | ✅ 实测 | **D1 最终裁决：先完整盘点，不删除、不迁移**。独立盘点报告见 `D1_ASSET_INVENTORY.md`：五类资产分类、历史 TOP 大对象、Pages **抽样**实测可达、12 组内容重复、`.git` 全松散对象未打包。三级处置（删工作区/排除发布/清历史）互相独立，**Phase 0 与 Phase 1 均不执行，均待用户逐项单独授权**；`git gc` 虽不重写历史，**仍属 Git 写操作，需独立授权**；D5 历史 Markdown 整理与 D1 **分开处理、分别授权** |
| D2 | iPhone/Safari 真机未测 | ✅ Round 8 BLOCKED | 玻璃/水滴/阴影在 iOS 的表现只有 Chromium 仿真证据；升级前完成一次真机基线记录。**C3 裁决放大了此项权重**：移动端折射常开后 iOS Safari 的 SVG-in-backdrop 实际能力与帧率是关键未知项 |
| D3 | 单页 → 多页重构面 | 🔶 | main.js 传统 script 全局函数互相调用（如 `$('#nav-toggle')` 选择器耦合 HTML id），拆分需先 ES module 化或维持单文件分段。**Phase 2 决策：先迁单文件 shared.js（传统 script，同现状加载模型），ES module 化按页渐进，不做一次性大改** |

### 中优先

| # | 债务 | 等级 | 说明 |
|---|---|---|---|
| D4 | muted 文字对比度 4.22:1（#64748b on #eef2f9） | ✅ ui-ux 审计 | WCAG AA 不达标，设计系统阶段一并修 |
| D5 | 根目录约 19 份历史报告 MD | ✅ | 文档噪声，影响新协作者定位治理文档 |
| D6 | 无 404.html、无 sitemap/robots、og:image 缺失 | ✅ | 多页化时补齐 |
| D7 | `escapeHtml` 仅用于项目卡渲染；外链协议安全未系统化 | ✅ | 新模板凡插值外部数据（文章 frontmatter、项目名、Collection/Toolbox 链接）必须走同一转义路径；**外部 URL 安全按用途校验（对齐契约草案 §11）**：①协议校验——普通外部网页链接仅允许 `https:`，站内相对路径不适用外链规则，`mailto:`/`tel:` 等合法功能协议按功能单独放行，`javascript:` 等其他 scheme 一律拒绝；②rel 属性——`rel="noopener noreferrer"` 仅用于 `target="_blank"` 等适用的新窗口外链场景；两项措施独立，不得混为一谈（现范本 index.html:90 已有，推广到新页） |

### 未验证风险（⚠️ Phase 1–3 需实测）

- 目录式路由在 Pages 的路径解析（推断可用，未实测）
- 传统 script shared.js 多页加载行为（推断可用；ES module 迁移为渐进可选项，未验证）
- **DPR 变化下位移图清晰度**：ResizeObserver 不感知 devicePixelRatio 变化，偏移图按 CSS 像素生成——跨屏拖动/浏览器缩放后折射是否劣化未验证（Phase 1 观察项 + C3 测试矩阵覆盖）
- **能力检测替代 UA 嗅探的可靠方案**：候选探测手段均未验证，Phase 1 设计并实测后才可替换（见 §2.1）
- 新背景下 SDF 折射观感（取样对象改变，参数必须重标定；移动端分档同步标定）
- ~~预生成噪点贴图与 feTurbulence 禁令的字面边界~~（**已由 C1 裁决解决**：静态颗粒明确允许；机制区别保留——预渲染静态位图 ≠ 运行时 feTurbulence 滤镜，后者仍禁）

---

## 6. 结论

现站是**健康、零依赖、可平滑演进的单页站**：玻璃体系、动效体系、可访问性基础都已是可复用资产，
不需要也不应该重写。升级的实质工作 = **背景体系替换 + 单页拆多页 + 设计 token 分层 + 3D 增量接入**，
其中导航/主题/玻璃/动效等前端代码**大部分可直接复用（🔶 架构估算，约 60%+，未做逐行代码量统计，不得作为已测指标引用）**。

最大的前置动作：**契约 v2.0 草案经用户审阅批准（授权 A）**——C1 背景、C2 折射范围、C3 移动端折射、D1 只盘点四项裁决已全部写入草案 `PROJECT_DESIGN_CONTRACT_v2.0_DRAFT.md`。**授权 A 使 C1/C2/C3/D1 裁决成为正式设计验收依据**（批准前 v1.0 仍为现行契约）；**授权 A 不自动构成 Phase 1 实施授权（授权 B）——Phase 1 必须另行获得用户明确授权**。各阶段所需内容与技术输入**按 `IMPLEMENTATION_PLAN.md` 对应阶段门槛分别处理**（如 Phase 1 开工前的内容清单、Phase 2 内容源、Phase 3 模型方向等），**不得把所有阶段输入笼统描述成 Phase 1 整体开工的统一条件**。D1 资产处置、D5 文档整理、git gc、v1.0 归档、v2.0 文件改名或迁移**均不包含在授权 A/B 中，须独立授权**。

下一步见 `IMPLEMENTATION_PLAN.md`、`D1_ASSET_INVENTORY.md`（D1 只读盘点）与 `PHASE0_FINAL_REVIEW.md`（最终一致性审查表 + 待批准清单）。
