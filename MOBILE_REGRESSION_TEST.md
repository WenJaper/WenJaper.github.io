# WenJaper 移动端回归测试报告（Round 8）

测试工具：Playwright Chromium（headless），临时本地服务（用后即关）。
结果分级：**PASS** = 实际测试通过；**FAIL** = 实测失败；**BLOCKED** = 当前环境无法测试（不得写成 PASS）。

## 1. 自动化回归（m8-regression.js，19/19 PASS）

### 移动端 390×844（touch + DPR2）

| # | 测试 | 结果 | 关键数据 |
|---|---|---|---|
| T0 | 面板在 body / 阴影层存在 / 菜单 SDF active | PASS | `BODY` / `sdfState=active`（header 折射按设计在移动端 suspended） |
| T1a | 铺张中途：阴影层淡入+面板无阴影+几何同步+z 序+clip 生效 | PASS | opacity 0.69（过渡中）、panelShadow=none、z 48<49 |
| T1b | 稳定态：settled clip=none + 阴影满幅 + 高度同步 + aria | PASS | opacity=1、高度差<2px |
| T1c | 收拢后阴影同步隐藏 | PASS | opacity→0、aria=false |
| T1d | 快速开关×5 状态一致无残留 | PASS | settled 仅存在于 open、阴影类一致 |
| T2 | 第一次下滑立即触发吸附 | PASS | **delta=19–31ms**（修复前：延迟到滚动结束） |
| T3 | 吸附中布局零位移 | PASS | spacer 46/46px，stats 文档位 665.5→665.5 |
| T4 | 停止滚动后控件静止 | PASS | 55 帧采样抖动 **0px** |
| T5 | 返回顶部归位触发（≤150ms）+ 槽位精确 + 无残留 | PASS | delta 27ms、slot Δ=0.0px、无 spacer/内联残留 |
| T6 | 快速反复×4 + 滑行途中反向 | PASS | 终态 IN_PLACE、无错位无残留 |
| T7 | 六档视口（320/360/375/390/414/430）无横向溢出 + 面板入视口 + 阴影同步 | PASS | 溢出全部 0px |
| T8 | 主题快速切换×5 状态一致 + 真实 tap 验证 | PASS | aria-pressed 与 body.dark 同步 |
| T9 | 跨断点迁移（390↔1000）：面板归位/菜单复位/阴影层重建 | PASS | — |
| — | 全程控制台 | PASS | **0 页面错误** |

### 桌面 1280×800 回归

| # | 测试 | 结果 | 关键数据 |
|---|---|---|---|
| D0 | header SDF active + 面板行内布局 + 无阴影层 | PASS | — |
| D1 | 吸附位 = 导航右端 +12px | PASS | left=859.3 = expect 859.3 |
| D2 | 归位干净（无 fixed/无 spacer/无内联） | PASS | — |

注：测试过程中发现的两个"失败"均为测试脚本自身问题（对 rect 调 closest；6 次切换断言算术错误），非产品缺陷，已修正后全过。

## 2. 视觉目检

- `m8-menu-mid.png`：铺张中途无半圆灰晕，玻璃与文字正常。
- `m8-docked.png`：左下角停靠稳定，与右下角回顶按钮分离，内容无错位。
- `m8-menu-dark.png`：深色面板玻璃质感与可读性正常。
- `m8-desktop-docked.png`：桌面吸附位正确。

## 3. BLOCKED（当前环境无法测试，需真机）

| 项 | 说明 | iPhone 手动测试步骤 |
|---|---|---|
| iOS Safari 真机渲染 | 无 iPhone 设备 | 打开 `https://wenjaper.github.io/` → Safari 打开菜单，观察铺张全程阴影是否连续、无半圆灰晕；快速开关 5 次观察残影 |
| iOS 动量滚动触发时机 | 同上 | 从顶部快速下滑（甩动）：主题按钮应在**滑过首屏时**即开始水滴滑落（而非滚到底才动）；到底部停住观察 2 秒无抖动；上滑回顶观察归位动画 |
| iOS 地址栏收展 | 同上 | 下滑使地址栏收起、上滑展开各 3 次，观察左下角按钮是否平滑跟随（≤0.4s 滑动）无瞬跳 |
| 横屏 / 旋转 | 同上 | 菜单展开时旋转屏幕：面板重新对齐导航胶囊、水滴动画不残留 |

## 4. 性能验收（Chromium 仿真）

- dock/droplet 全程 transform-only（合成器驱动），rAF 采样 55 帧无布局抖动。
- scroll 处理器均为 passive + rAF 节流（dock 检测 / NavTextAdapt / toTop）。
- 六档视口扫描无横向溢出、无明显掉帧。
- 真机帧率（iPhone）为 BLOCKED 项，建议真机 Safari 滚动全页观察。

## 5. 结论

- 自动化覆盖范围内 **19/19 PASS**，覆盖任务书全部可本地验证的验收条目。
- 桌面端行为与修复前一致（D0–D2 + header 折射未动）。
- iOS Safari 真机项如实标注 BLOCKED，请按 §3 步骤在 iPhone 上执行；如有异常请截图反馈（注明 iOS 版本与 Safari 版本）。
