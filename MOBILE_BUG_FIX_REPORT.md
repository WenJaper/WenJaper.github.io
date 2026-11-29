# WenJaper 移动端 Bug 修复报告（Round 8）

前置审计见 `MOBILE_BUG_AUDIT.md`。修复遵循：只改必要部分、复用现有变量、不动桌面端观感、不降玻璃质感、不删任何既有动效。

## 1. P0-A 导航阴影：独立阴影层

**修改**：`main.js setupNavigation()`、`style.css` 移动端 `.nav-links` 块。

- 面板自身移除 `box-shadow`（水滴铺张时不再有任何可从圆弧外泄漏的阴影源）。
- 新增 body 下兄弟层 `.nav-links-shadow`（z 48 < 面板 49 < header 50），与面板同几何（`positionPanel` 同步 top/left/width/height），随 `open/close` 用**同一 560ms 同缓动**淡入淡出。
- 明确不用 wrapper + drop-shadow 方案：祖先 `filter` 会形成 backdrop root，再次杀死面板的 backdrop-filter 毛玻璃（Round 6 已验证同类问题）。
- settled 机制保留（铺张完成后移除 clip-path，减少常驻裁剪开销）。

**行为对比**：

| 场景 | 修复前 | 修复后 |
|---|---|---|
| 铺张过程中 | iOS 类引擎底部露出灰色半圆晕 | 阴影随水滴淡入，无半圆、无泄漏 |
| 铺张完成瞬间 | 阴影形状突变（半圆→矩形） | 阴影已满幅，零跳变 |
| 收拢过程 | — | 阴影同步淡出，全程连续 |
| 快速开关×5 | — | 状态一致，无残留（回归 T1d PASS） |

## 2. P0-B 主题吸附：三处根因修复

### 2.1 触发时机（B1）— IntersectionObserver → rAF 节流 scroll 判定

**修改**：`main.js setupThemeDock()` 检测层重写。

- `scroll / resize / orientationchange / visualViewport.resize` 统一 → rAF 节流的 `evaluate()`：每帧至多一次 `getBoundingClientRect`（纯读，无布局抖动）。
- 判定：`anchor.bottom < -2`（2px 迟滞带防边界横跳）且 `scrollY > 80` → dock；`anchor` 重新入视口 → undock。
- iOS 动量滚动期间 scroll 事件持续派发，触发时机与引擎 IO 投递策略无关。
- 实测：滚动后 **~20–30ms** 内触发（修复前：延迟到滚动结束）。

### 2.2 停止滚动抖动（B2）— 流内占位

**修改**：`main.js dock()/undock()`、新增 `.theme-dock-spacer`。

- dock 时在 `.hero-visual` 内、控件原位插入**同高占位块**（实测 46/46px 精确），undock 时随控件归位同步移除（布局净变化为零）。
- 吸附/归位全程页面内容**零位移**（回归 T3：stats 文档位 before=665.5 after=665.5）。

### 2.3 状态机（S1/S2/S3）

**修改**：`main.js setupThemeDock()` 全量重写；`style.css .theme-control.docked(.settled)`。

- 显式状态 `IN_PLACE / DOCKING / DOCKED / UNDOCKING`：同一时刻单一状态；反向操作**先读视觉位置 → 断开 onfinish → cancel**，旧回调不可能覆盖新状态；onfinish 校验状态后才提交；终帧 = identity + fill: backwards → 无 transform 残留。
- 目标坐标在动画开始前定格，DOCKING/UNDOCKING 期间 resize 不重算；DOCKED 中视口变化经 settled 的 top/left/bottom 过渡平滑吸收（新增 bottom 过渡，覆盖 iOS 安全区 env 瞬变）。
- 落点压扁回弹 + 附着光环完整保留（仅 reduced-motion 跳过，与原逻辑一致）。
- dock resize 监听补 passive。

## 3. 轻微问题一并修复

| 文件 | 修改 |
|---|---|
| `main.js setupNavigation` | Escape 仅在菜单打开时生效；跨断点迁移前 closeMenu 复位状态 |
| `main.js setupNavTextAdapt` | measure 亦走 rAF 节流（密集 scroll 下 elementsFromPoint×14 每帧至多一次） |
| `style.css .to-top` | `bottom: calc(24px + env(safe-area-inset-bottom, 0px))` 安全区适配 |

## 4. 未改动项（明确声明）

- 桌面端布局、导航胶囊玻璃参数（tint/blur/sat/SDF 折射 strength 14）、水滴铺张动画、磁吸/按压/涟漪、主题系统逻辑**全部未动**。
- 未新增第三方依赖、未使用 `!important`、未创建重复交互系统。
- `.to-top:active` 双按压语义保留（审计 L4，无视觉冲突）。

## 5. 修改文件清单

| 文件 | 位置 | 内容 |
|---|---|---|
| `main.js` | `setupNavigation()` | 阴影层创建/几何同步/open-close 联动/断点迁移复位/Escape 守卫 |
| `main.js` | `setupThemeDock()` | 状态机重写 + rAF 检测 + 占位块 + resize 守卫 |
| `main.js` | `setupNavTextAdapt()` | measure rAF 节流 |
| `style.css` | 移动端 `.nav-links` 块 | 移除面板 box-shadow；新增 `.nav-links-shadow`；dock bottom 过渡；to-top 安全区 |
