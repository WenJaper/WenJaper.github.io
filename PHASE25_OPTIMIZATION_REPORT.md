# PHASE25_OPTIMIZATION_REPORT.md — Phase 2.5 光学与形态优化报告

> 对应任务书验收标准：每个重点项目提供新旧对照 + ON/OFF 对照 + 真实录屏 + 性能区分环境。
> 根因分析详见 `PHASE25_DIAGNOSIS.md`（问题 A 经三盒对照实验实证）。
> 本轮只修改 `prototype/`；正式网站文件、四份研究文档、Phase 2 原始截图均未触碰；零 git 操作。

---

## 1. 修改总览（根因 → 修改 → 证据）

| # | 验收问题 | 根因 | 修改 | 新证据（phase25-*） |
| --- | --- | --- | --- | --- |
| B1 纯黑 | 材质断层 + 白边 + 深字黑底不可读 | filter region 边界出界透明填充 + 四层白边 + 玻璃无背景明暗自适应 | region 外扩 48px；白边家族移除；**背景自适应变体**（黑底→深色玻璃+浅字，不铺白） | `phase25-04-optical-black.png`（旧：`03-optical-bg-black.png`） |
| B2 纯白 | 断层 + 白描边 | 同上 | 同上（浅色变体靠 tint/阴影/受光面定位） | `phase25-04-optical-white.png` |
| B3 复杂图片 | 断层 + 塑料膜折射 | region + 向外拉伸位移 | region 修复 + 折射场重做（见 §2） | `phase25-04-optical-image.png` |
| B4 光斑折射 | 塑料膜感 | 单向外拉 + 窄带 + pow 剖面 | **向内压缩** + 宽带 + smoothstep C1 + 角部增益 | `phase25-02-refract-on.png` vs `phase25-03-refract-off.png` |
| B5 深色材质 | —（通过，基准） | — | 深色 tint +0.2 与三级档完整保留 | `phase25-07-optical-dark.png` / `phase25-08-material-dark.png` |
| B6 FLIP | 待继续检查 | pill/容器同为 999px 全圆角 | 容器/pill 圆角分离 + 三组方案 | `phase25-09-navshape-{a,b,c}.png`、`phase25-10/11-flip-*` |
| B7 Dock | 比例/安全区/圆角 | 全胶囊 + 固定 bottom 20px | safe-area 适配、44px 触摸目标、圆角联动 | `phase25-13-dock-hover.png`、`phase25-18-mobile-dock.png` |

## 2. 四项核心改造明细

**① 完整圆角材质覆盖（lab.js）**
- 滤镜 region 从硬编码 `0,0,100%,100%` 改为按元素尺寸外扩 `LENS_MARGIN=48px`（覆盖 blur 16px 的 3σ=48 与折射上限 40px）；
- 位移图 canvas 扩为 region 尺寸，SDF 圆角矩形绘制在元素 bbox 对应位置 → feImage 1:1 对齐；
- 实证链：`diag25-region.html` 三盒对照（`phase25-diag-region-{b1,b2,b3}*.png`）——region=100% 边缘白雾衰减带，外扩后与 CSS blur 基准一致。**修复后中心、四边、四角材质连续无断层。**

**② 折射场重做（lab.js）**
- 位移方向：向外拉伸 → **向内压缩**（真实玻璃边缘"厚度聚光"）；
- 带宽：`min*0.3, 12–48px` → `min*0.24, 20–72px`；
- 剖面：`pow(t,2.2)` → `smoothstep(t)`（C1 连续，内边界无变形接缝）；
- 角部曲率增益 ×1.15（四角弯光强于直边）；
- 默认强度 14 → 10px。验证：`phase25-02-refract-on.png` 边缘圆点位移清晰、中心平整、无撕裂无放大镜感；`phase25-03-refract-off.png` 全部笔直。

**③ 高光系统重做（lab.css）——透明 ≠ 白色**
- 删除四层白边：border 0.34→0.08、顶部 inset 白线 0.9、24px 白渗光、::after 四向白线 0.55/0.66、conic 全环 0.92 全部移除；
- 替换为：**顶部受光面渐变**（有方向性，`--g-spec-top` 随方案 0.14–0.32）+ **底部环境遮蔽暗化内缘** + **g-arc 改为仅顶部 ±34° 的环境反射弧**（峰值 0.24–0.32 随方案/明暗联动）；指针光斑峰值 0.9→0.5；
- 结果：玻璃轮廓由 tint/阴影/折射定位，不再有"描边模拟透明"。

**④ 背景自适应变体（lab.css，B1 关键）**
- `body[data-bg='black'] .stage .glass` → 深色变体：`rgb(26 29 38 / tint+0.22)` + 浅色文字 + 深色 ::after + 浅色选中 pill；
- 不铺白、不降透明度蒙混——玻璃跟随背景明暗切换材质变体（iOS 真实行为）。

## 3. A/B/C 材质方案与导航形态（控件实时切换）

- **材质方案**（工具栏「材质方案」分段，作用于全局 tokens）：A 极致透明（tint 0.08/blur 7/高光 0.14）/ B 平衡（0.14/10/0.24，默认）/ C 强光学（0.19/13/0.32）。同背景同尺寸同内容横评：`phase25-05-{black,white}-mode-{a,b,c}.png` 六张。
- **导航形态**（工具栏「导航形态」分段）：A 方正 16/11/16、B 平衡 20/14/20、C 软胶囊 26/18/24（容器/pill/Dock 分离）：`phase25-09-navshape-{a,b,c}.png`。
- 移动端工具栏窄屏换行后不再呈椭圆（--radius 改 32px 固定大圆角，`phase25-17-mobile-full.png`）。

## 4. 真实测试结果（环境严格区分）

| 环境 | 性质 | 结果 |
| --- | --- | --- |
| **Edge 真浏览器**（msedge channel，带负载 6s 滚动+指针扫掠） | 真实 | **avg 60 fps（采样全 60）**，console 0 错误——region 外扩+大位移图未伤性能 |
| **Firefox 真浏览器** | 真实 | 折射正确禁用 + blur-only 回退，console 0 错误，`phase25-16-firefox.png` |
| Chromium（Playwright headless） | 软渲染基准 | 带负载 ~12 fps（无 GPU 所致，仅回归用，不代表真实设备） |
| 移动端模拟（390×844 + iPhone UA） | 模拟 | 折射正确禁用、布局无溢出、Dock 形态正常；**非真机** |
| Safari 桌面 / iPhone 真机 | **未测试** | 本机无条件，不做声称 |

录屏：`prototype/recordings/phase25-liquid-glass-lab-demo.webm`（真实操作：折射滑杆扫掠 → 六背景 → A/B/C 方案 → 导航滚动/FLIP/下拉 → Dock → 动效重播 → 深色切换）。

## 5. 已知限制与未解决问题（如实）

1. **色带对折射不敏感**：水平直线+横向渐变在位移场下物理上几乎无形变（直边位移沿法线，对水平线只产生水平推移）。网格线/圆点是折射观察纹理；若需要色带也可见变形，可在色带上叠加一条细纹理线（待验收拍板）。
2. **背景自适应变体目前仅对纯黑背景显式生效**；渐变/图片等含局部暗区的背景仍靠 tint+遮蔽兜底（旧版通过项，未退化）。全量"逐像素背景亮度自适应"需要每元素采样 backdrop，成本高，建议 Phase 3 议。
3. Safari/iPhone 未真机验证（WebKit 的 blur 过渡、玻璃层叠、safe-area 真机表现未知）。
4. 位移图生成：大元素（含 margin）一次性 ~60ms（初始化/resize），运行时零开销。
5. 深色环境与黑底变体同时生效时值一致，无冲突；但 `data-bg='black'` 与 `data-env='dark'` 的组合语义（黑底+暗环境）未单独设计档位。

## 6. 如何验收

1. 服务已在运行：打开 `http://127.0.0.1:8765/prototype/liquid-glass-lab.html`（Chrome/Edge 完整体验）
2. 重点操作：切「纯黑」看深色变体与可读性 → 光学区拖折射 0→30 看边缘压缩弯光 → 关折射对比 → 「材质方案」A/B/C 在黑/白底横评 → 「导航形态」三方案 → 导航滚动收缩/FLIP → Dock hover → 重播入场
3. 静态证据：`prototype/screenshots/phase25-*.png`（27 张，Phase 2 原始证据全部保留未覆盖）
4. 录屏：`prototype/recordings/phase25-liquid-glass-lab-demo.webm`

## 7. 状态分级

- ✅ 已真实实现 + 已测试通过：region 修复（三盒实证）、折射向内压缩场（ON/OFF 对照）、白边移除、背景自适应变体（黑/白/深色回归）、导航三形态、Dock 修正、Edge 60fps、Firefox 回退
- 🎨 仅模拟验证：移动端布局/Dock（UA 模拟）、触摸交互分支（代码审查）
- ❌ 未实现/未验证：Safari/iPhone 真机、逐像素背景亮度自适应、色带折射可视化

**本阶段零 git 操作，基线 `e8b2fb9` 未动。完成后停止，等待人工验收，不进入正式网站迁移。**
