# WenJaper 移动端 Bug 审计清单（Round 8）

审计基准：本地 `c293fab`（= 远端 main / fix 分支，已核对一致，无未推送修改）。
审计范围：`index.html`（211 行）、`style.css`（675 行）、`main.js`（968 行）。
状态分级：**已确认**（代码定位 + 可复现）/ **高度疑似**（代码定位 + 平台已知行为，真机待验）/ **待真机复现**。

## P0-A 导航面板阴影异常

| # | 问题 | 状态 | 根因定位 |
|---|---|---|---|
| A1 | 打开菜单时底部短暂出现灰色半圆阴影随后消失 | 已确认 | 面板 `box-shadow` 与动画 `clip-path` 同元素。部分引擎（iOS Safari 等）clip-path 不裁剪 box-shadow → 铺张中阴影从水滴圆弧外露出成半圆；settled 移除 clip 后阴影形状突变（"随后消失/突变"） |

关联结构：`setupNavigation()` / `.nav-links`（style.css 移动端块）/ `.nav-links.open.settled`。

## P0-B 深色模式按钮水滴吸附

| # | 问题 | 状态 | 根因定位 |
|---|---|---|---|
| B1 | 第一次下滑不触发吸附，滑到页面底部附近才出现动画 | 已确认 | 触发完全依赖 IntersectionObserver（观察 `.hero-visual`，threshold 0）。WebKit 在 iOS 动量滚动期间 IO 回调投递显著滞后，常延迟到滚动停止才结算 |
| B2 | 到达底部停止滑动时按钮抖动一下 | 已确认（双根因） | ① 滞后的 IO 在滚动停止时才触发 dock，用户看到"突然滑一下"；② `.theme-control` 在 `.hero-visual` 内部，dock 时 `position:fixed` 脱离文档流 → 移动端单列布局 hero-visual 高度塌缩 ~54px → 下方全部内容瞬间上跳 |
| B3 | 上滑返回顶部能触发动画（归位） | 已确认（设计如此） | undock 是设计行为；B1 修复后下滑同样即时触发，观感对称 |

## 状态机 / 动画系统

| # | 问题 | 状态 | 根因定位 |
|---|---|---|---|
| S1 | 无显式状态机，仅布尔 `docked`；反向操作与旧动画 onfinish 存在竞态窗口 | 已确认 | 旧 `dock()/undock()` 无状态校验，旧回调可能覆盖新状态（Round 7 已部分缓解，未系统化） |
| S2 | 动画中途 resize 会重算坐标打断动画造成落点漂移 | 已确认 | 旧 resize 处理器在 DOCKING 期间也写入 `top/left` |
| S3 | 移动端 `bottom`（env 安全区变化）无过渡，瞬跳 | 已确认 | `.docked.settled` transition 只含 top/left |
| S4 | WAAPI 与 CSS transition 争抢同一元素 | 已排除 | `.settled` 的 top/left 过渡仅在动画结束后挂载；`.magnetic` 的 transform 在按钮内层、dock transform 在外层包装器，二者不冲突 |

## 事件 / 监听 / 观察器

| # | 问题 | 状态 | 根因定位 |
|---|---|---|---|
| E1 | 重复事件监听 | 未发现 | 各 setup 均有幂等守卫（`dataset.*Ready`），初始化链单次调用 |
| E2 | IO 反复触发导致乒乓 | 已排除 | dock 后 anchor 尺寸变化不会使 hero-visual 重新入视口；dock()/undock() 有幂等守卫。但 IO 投递滞后问题真实存在（B1），已整体替换 |
| E3 | dock 的 resize 监听未标 passive | 已确认（轻微） | 已修复 |
| E4 | NavTextAdapt 的 `measure()`（14 次 elementsFromPoint）在 scroll 事件同步执行，未 rAF 节流 | 已确认（轻微） | 已修复 |
| E5 | Escape 键在菜单未开时也执行 closeMenu | 已确认（轻微） | 已加 open 守卫 |
| E6 | 跨断点（900px）迁移时菜单 open 状态不复位 | 已确认（轻微） | 迁移前先 closeMenu |

## 布局 / 平台

| # | 问题 | 状态 | 根因定位 |
|---|---|---|---|
| L1 | 回顶按钮无底部安全区适配（iPhone home indicator 区域） | 已确认 | 已加 `env(safe-area-inset-bottom)` |
| L2 | iOS 地址栏收展导致 fixed bottom 锚定元素随视口底移动 | 高度疑似 | 平台固有行为（bottom 锚定语义如此，原生 App 同样表现）；settled 过渡已吸收坐标类变化 |
| L3 | iOS 真机 clip-path + backdrop-filter + 独立阴影层综合表现 | 待真机复现 | 桌面 Chromium 已验证逻辑，见回归报告 BLOCKED 项 |
| L4 | 桌面端 `.to-top:active` scale(0.9) 与 `.magnetic.pressed` 双按压语义并存 | 已确认（有意保留） | 鼠标按下时 ：active 优先级更高、位移 ~0 时效果一致，无视觉冲突 |

## 结论

- 未发现重复 CSS 规则冲突（`.site-header.glassy.glassy` 双块为同元素不同属性，级联合并无害）。
- 未发现多动画系统修改同一元素 transform 的冲突。
- P0 问题（A1 / B1 / B2）全部定位到确定性根因，修复见 `MOBILE_BUG_FIX_REPORT.md`。
