# LIQUID_GLASS_PROTOTYPE_REPORT.md — Phase 2 原型实测报告

> 对应任务书第九章交付标准。**状态分级口径**（不做任何夸大）：
> ✅ 已真实实现 + 已测试通过 ｜ 🟡 部分实现 ｜ 🎨 仅视觉模拟（有实现但未经真实验证）｜ ❌ 暂时无法实现
> 截图仅证明静态状态存在，动态效果以录屏 + 代码路径为准。

---

## 1. 交付物清单

| 文件 | 说明 |
| --- | --- |
| `prototype/liquid-glass-lab.html` | 实验室入口（五大区域 + 全局控制台 + 六背景） |
| `prototype/lab.css` | tokens 材质/光学/背景/动效样式（~1000 行） |
| `prototype/lab.js` | 能力检测、SDF 折射滤镜、指针状态机、FLIP、动效编排（~700 行） |
| `prototype/screenshots/*.png` | 19 张实测截图（命名 `01–19`，含六背景/明暗/交互/导航/Dock/移动端模拟） |
| `prototype/recordings/liquid-glass-lab-demo.webm` | 40 秒真实操作录屏（1280×800，Playwright 录制） |
| `LIQUID_GLASS_PROTOTYPE_REPORT.md` | 本报告 |
| 测试台（仓库外） | `~/.workbuddy/tools/labtest/`（Playwright 脚本 + results.json），不给网站增加任何运行时依赖 |

## 2. 执行前检查结论（未破坏任何已有成果）

- 未提交改动 **原样保留**：`README.md` / `index.html` / `main.js` / `style.css`（此前液态玻璃预览轮次）+ 4 份研究文档，全程零提交、零重置、零覆盖。
- 基线：远端 `main` = `e8b2fb9`（Add friend site link），随时可回滚。
- 本阶段只新增 `prototype/` 目录与本报告，**正式网站文件未被触碰**（git diff 确认无新增改动）。

## 3. 状态分级总表

| 能力 | 状态 | 实现位置 | 验证证据 |
| --- | --- | --- | --- |
| 三级材质 Clear/Regular/Tinted | ✅ | lab.css §3（tokens §1） | 截图 02/07 |
| 透明度/blur/saturate 实时调节 | ✅ | lab.js §7 | 录屏 0:00–0:10 |
| 明暗环境切换（深色自动降透明） | ✅ | lab.css `html[data-env]` | 截图 06/07 |
| 背景映射（backdrop 采样透色） | ✅ | CSS backdrop-filter 天然采样 | 截图 03×6、录屏 0:10–0:20 |
| 背景扩散（可调 blur 0–16px） | ✅ | lab.js §6 滑杆同步 | 截图 diag-on/off |
| **SDF 边缘折射（中心平整）** | ✅（仅 Chromium） | lab.js §6 `buildMapDataURL` + `applyRefraction` | diag-on/off 对比 + 录屏 |
| 镜面高光跟随指针/触摸 | ✅ | lab.js §5 `.g-spec` transform 驱动 | 截图 08、录屏 0:05–0:15 |
| 菲涅尔边缘（受光环+暗化内缘，可开关） | ✅ | lab.css §5 `.g-arc` + `.glass::after` | 截图 05（关）vs 03（开） |
| 深度阴影（多层投影，可开关） | ✅ | lab.css §3 `--shadow-outer` | 截图 05 |
| Hover 上浮 / 磁吸 / 按压物理 / 涟漪 | ✅ | lab.js §8 | 截图 08/09、录屏 0:30–0:38 |
| 触摸高光 + 触摸按压 | 🎨 | 同一 pointer 状态机，coarse 指针降级 CSS | 代码路径经移动端模拟验证（18/19），**无真机** |
| 导航收缩/恢复（滚动方向） | ✅ | lab.js §9（rAF 合并 scroll） | 截图 10、录屏 0:20–0:28 |
| 选中 pill FLIP 迁移 | ✅ | lab.js §9 `moveIndicator` | 截图 12/13、录屏 |
| 玻璃下拉 + 视觉连续性 | ✅ | lab.css `.nav-menu`（兄弟节点防裁剪） | 截图 11 |
| GlassDock（放大/触摸按压） | 🎨 | lab.js §10 | 截图 14（hover 放大桌面实拍）；触摸分支仅代码审查 |
| 页面进入编排 / 分层 stagger | ✅ | lab.js §11 + lab.css §15 | 截图 15、录屏 0:38–0:40 |
| 玻璃光学入场（tint 深→浅 + 扫光） | ✅ | `@property --tint-a` + keyframes | 截图 15、录屏 |
| 滚动 Reveal（stagger 70ms） | ✅ | IntersectionObserver | 录屏（motion 区） |
| 背景光斑运动（transform 驱动） | ✅ | lab.css §9 blob keyframes | 截图 02/15 |
| 六种背景全局切换 | ✅ | lab.js §3 | 截图 03a–f |
| prefers-reduced-motion / 动画开关 | ✅ | lab.css §19 + lab.js §2 | 代码路径（未逐项截图） |
| Safari（桌面/iOS）真机 | ❌ 未测 | — | 本机无 Safari/iPhone，**不做声称** |
| GIF 格式录屏 | ❌ | webm 已交付 | 环境内无完整 ffmpeg（详见 §8） |

## 4. 五大区域实现要点

**A Material Lab**：三预设卡同背景横评 + 自定义试样接滑杆（tint 0.02–0.8 / blur 0–20 / sat 1–2.4）。实测确认：Clear(8%)→Tinted(46%) 梯度明显，blur>16 开始伤文字边缘（与研究结论一致，控制台有提示）。

**B Optical Lab（重点）**：
- 折射 = 运行时 canvas 生成**圆角矩形 SDF 位移图**（R/G 通道编码位移向量，128=零位移）→ `feImage(preserveAspectRatio="none")` → `feDisplacementMap(scale=强度×2)` → 链式 `saturate`。**位移仅在边缘带（min 边 30%，12–48px）内按 pow(t,2.2) 沿法线向外**，中心严格为 0——满足"不许整面噪声位移冒充"。
- 实证：扩散 0 + 强度 40 时开关折射逐像素对比（diag-on 293KB vs diag-off 223KB），ON 图边缘圆点明显弯移、左上圆角电路线弯曲，OFF 图全部笔直；色带透过玻璃扩散光晕明显。
- 折射滤镜按元素尺寸生成并挂 ResizeObserver 重建；能力判定 = `window.chrome` + UA 双信号（headless 下 `window.chrome` 缺失的坑已修），Safari/Firefox/iOS 自动回退 blur-only（双声明结构，对齐 ADR-4）。
- 六开关（映射/扩散/折射+强度/高光+强度+位置模式/菲涅尔/深度）全部实时生效。

**C Interaction Lab**：磁吸（R=对角×0.6，位移向量×0.18 限幅 6px，lerp 0.18）、按压（下沉 90ms / spring 回弹 220ms，`--press` 与磁吸 `--mag-*` 复合同一 transform）、涟漪（transform 动画自清理）、触摸高光（pointer 统一事件，coarse 下 CSS 降档）。

**D Navigation Lab**：内嵌滚动容器（不劫持整页）。胶囊玻璃导航 sticky；下滚 >24px 收缩（tint 0.22→0.4 + padding 收紧，走导航例外条款）、上滚恢复；FLIP pill（offsetLeft/width 测量 + transform 迁移，spring 300ms）；下拉是胶囊**兄弟节点**（避免 overflow:hidden 裁剪，修复过程中发现的问题），同材质 + 逐项 60ms stagger。GlassDock 固定底部、悬停指数衰减放大。

**E Motion Lab**：重播按钮（移除/强制 reflow/重加 `.is-live`）；时序 0ms 背景→260ms 标题 clip-path→420ms 按钮镜面闪现→560/640ms 玻璃光学入场（tint 0.55→0.22 via `@property` + 一次性扫光）；Reveal 只进一次；光斑/悬浮均为 transform 循环。

## 5. 背景环境系统

六背景（纯黑/纯白/高饱和渐变/复杂图片/动态光斑/网格电路）作用于**所有舞台**（同一玻璃跨背景切换）。复杂图片为**程序化 canvas 生成**（渐变天空+光晕+双层山体+胶片颗粒，dataURL 注入，离线可用）。实测观察：黑/白底上玻璃靠菲涅尔边缘成形；高频电路底上扩散价值最大；光斑底折射最明显。

## 6. 浏览器兼容性实测结果

| 环境 | 引擎 | backdrop-filter | 折射 | Console 错误 | 备注 |
| --- | --- | --- | --- | --- | --- |
| Chromium（Playwright） | Blink | ✓ | ✓ 生效（diag 证实） | 0 | 无 GPU 软渲染 |
| **Edge（真浏览器）** | Blink | ✓ | ✓ | 0（favicon 404 已修） | 截图 16 |
| Firefox（真浏览器） | Gecko | ✓ blur-only | ✗ 自动禁用+文案说明 | 0 | 截图 17 |
| 移动端模拟（iPhone 视口+UA） | Blink（伪装） | ✓ blur-only | ✗ 自动禁用 | 0 | 截图 18/19 |
| Safari 桌面 / iOS 真机 | WebKit | **未测** | **未测** | — | 本机无条件，不声称通过 |

## 7. 性能实测

| 场景 | 结果 | 说明 |
| --- | --- | --- |
| Edge 真浏览器带负载（6s 滚动+指针扫掠） | **avg 60 fps，min 58** | GPU 合成环境，符合 ≥55fps 红线 |
| Edge 空闲 | 58–60 fps | — |
| Chromium headless 带负载 | avg 15 fps | **headless 无 GPU 软渲染所致**，不代表真实设备；仅作回归基准 |
| 动画属性审计 | 只用 transform/opacity/clip-path + 注册的 `--tint-a` | 无 background-position/filter 动画 |
| 事件合规 | 指针/滚动合并单 rAF；rect 仅 pointerenter/resize 读 | 符合 MOTION_SPEC §8 红线 |

性能预算备注：实验室折射件 3 个（光学面板+胶囊+Dock 底）超出正式站"≤2"预算——**实验室有意为之**（对照测试），Phase 3 合并时按预算裁剪。

## 8. 已知问题与限制（如实清单）

1. **Safari/iPhone 未真机测试**：回退逻辑分支（折射禁用、blur-only、coarse 降档）已通过 UA 模拟验证代码路径，但 WebKit 真实表现（blur 过渡瞬切、玻璃层叠）未经真机证实。
2. **GIF 转换失败**：环境内 Playwright 自带 ffmpeg 无 GIF muxer，ffmpeg-static 下载被网络中断；已交付 webm（任务书允许"录屏或 GIF"）。
3. **feImage 位移图为元素比例拉伸**：非同尺寸元素共用一档时边缘带厚度随长宽比略变（实验室按元素逐一生成，无此问题；合并时需按档位预生成）。
4. **嵌套玻璃**（折射胶囊在光学面板内）为双层 backdrop 采样，真实站合并时避免嵌套。
5. **`@property --tint-a`**：Firefox 128+/Safari 16.4+ 才支持，旧引擎下光学入场的 tint 渐变退化为瞬切（opacity/transform 不受影响）。
6. **放大镜方向**：位移方向目前为"向外采样"，40px 强度下边缘拉伸感明显；若验收想要"向内挤压"观感，翻转位移符号即可（一行改动）。
7. 折射强度滑杆为像素口径（0–40px），与设计文档 objectBoundingBox 口径不同——像素口径可跨尺寸直觉调参，Phase 3 需择一写死。

## 9. 实测后建议回写 tokens 的参数

- 扩散默认 8px（光学试样）在六背景下均可读；正式站卡片建议维持 12px 档不变。
- 折射默认 14px、上限 40px：14px 在渐变/光斑下自然，>24px 开始"放大镜感"，正式站建议默认 0.45 档对应 ~10–14px。
- 深色 tint 加成 +0.2 观感成立，建议照此回写 DESIGN_SYSTEM §2。

## 10. 如何验收

1. 本地起服务：`python -m http.server 8765 --directory C:/Users/32886/Desktop/WenJasper`
2. 打开 `http://127.0.0.1:8765/prototype/liquid-glass-lab.html`（Chrome/Edge 体验完整折射；Firefox 看回退）
3. 重点操作：光标在光学试样上缓慢画圈 → 拖折射强度 0→40 → 切六种背景 → 光学区逐项关开关对比 → 导航内滚动看收缩/FLIP → 「更多」下拉 → GlassDock → 重播入场 → 🌙 深色环境 → 动画开关
4. 录屏：`prototype/recordings/liquid-glass-lab-demo.webm`（浏览器直接打开播放）

## 11. 下一步（Phase 3 输入）

验收后按组件逐个合并（每组件一个 commit 可回滚）：tokens → 材质/降级骨架 → GlassNavigation/GlassButton/GlassCard 替换 → 折射仅用于按钮/胶囊 → 移动端降档 → 删除旧版扫光/视差残留。合并前建议先对当前未提交状态做快照 commit（待你授权）。
