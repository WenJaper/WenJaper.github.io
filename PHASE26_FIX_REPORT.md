# Phase 2.6 修复报告：深色环境开关状态可辨识性

日期：2026-11-28 ｜ 范围：仅 `prototype/` ｜ git：零提交、零重置、零 stash

## 一、根因

深色环境下 ON 状态"蓝色提示"消失不是配色遗漏，而是一条 CSS 规则冲突：

```
.switch input:checked + .track        { background: var(--accent); }   /* 先 */
html[data-env='dark'] .switch .track  { background: rgba(255,255,255,.22); } /* 后 */
```

两条规则特异性同为 `(0,3,1)`，深色规则在源码中靠后 → **勾选态蓝色被灰轨道覆盖**，深色下 ON/OFF 只剩 18px 的滑块位移差，且 OFF 轨道 `rgba(255,255,255,0.22)` 与 ON 轨道颜色完全相同。

次级问题：`--accent: #4f46e5` 为靛蓝主题色，非任务书参考的 #1677FF 系状态蓝；6 个 checkbox 的 `label` 无文本无 `aria-label`（accessible name 缺失）；`input` opacity:0 且无 `:focus-visible` 样式（键盘焦点不可见）。

## 二、修改内容

### `prototype/lab.css`（重写 .switch 段 + reduced-motion 追加）

1. **变量化状态色**，定义在 `.switch` 上，特异性冲突彻底消除：
   - 浅色：OFF 轨道 `rgba(15,23,42,.18)`（原值保留）/ ON `#1677FF`（任务书参考色）/ 滑块白
   - 深色：OFF 轨道 `rgba(255,255,255,.14)` + 内描边 `rgba(255,255,255,.18)`（轮廓可辨）/ 滑块浅灰 `#d3d9e3` / ON `#2E8BFF`（同色相提亮，暗底饱和）
   - OFF 描边在 OFF/ON 两态都存在，ON 不依赖白边或高光表达
2. **滑块**：ON 白色 + 深色投影加深（蓝底上轮廓清晰）；OFF 深色环境浅灰。背景 200ms ease 与滑块 220ms spring 同步过渡
3. **键盘焦点**：`.switch input:focus-visible + .track` → 2px 蓝色 outline，offset 2px
4. **触控热区**：`input { inset: -6px }` 外扩至 54×36，视觉尺寸不变
5. **禁用态**：`opacity: .45` + `cursor: not-allowed`（此前 Firefox 折射禁用无视觉反馈）
6. `prefers-reduced-motion: reduce` 下开关 transition 全部置 none（状态即时切换）

### `prototype/liquid-glass-lab.html`

6 个 checkbox 补 `aria-label`（背景映射/背景扩散/边缘折射/镜面高光/菲涅尔边缘/深度阴影开关）。

### `prototype/lab.js`

**零改动**。开关功能逻辑（dataset 切换、滤镜链更新）不受样式重构影响。

### 未触碰

分段控件（材质/方案/导航形态/高光模式，`data-*` 属性组）、按钮型开关（动画/GlassDock/深色环境，`aria-pressed` 蓝底样式未被深色覆盖、本就正常）、滑杆、折射/高光/圆角/导航/Dock 的 Phase 2.5 视觉成果。

## 三、验证结果

实测数据（`phase26-results.json`，三浏览器 console 零错误）：

| 断言 | 结果 |
| --- | --- |
| 浅色 ON 轨道 | `rgb(22,119,255)` = **#1677FF** ✓（6/6 开关一致） |
| 浅色 OFF 轨道 | `rgba(15,23,42,0.18)` ✓ |
| 深色 ON 轨道 | `rgb(46,139,255)` = **#2E8BFF** ✓ + 滑块 `translateX(18px)` ✓ |
| 深色 OFF 轨道 | `rgba(255,255,255,0.14)` 深灰 ✓，零蓝色残留 ✓ |
| checked↔视觉一致性 | 全部 6 开关 × 2 环境 × 2 状态，`checked` 与轨道色逐一对应 ✓ |
| 折射开关功能（深色） | ON → `url("#sdf-lens-1") saturate(1.6)`；OFF → `blur(8px) saturate(1.6)` 回退链 ✓ |
| 映射/深度开关（深色） | `data-opt-mapping` / `data-opt-depth` on↔off 同步切换 ✓ |
| 键盘焦点 | Chromium/Edge programmatic focus 环可见；**Firefox 真实 Tab 导航**环 `2px solid #1677FF` 可见 ✓ |
| Edge 真浏览器 | 全流程复验通过，0 错误 |
| Firefox | 折射开关按设计禁用（灰态 45% 不误导），其余开关功能正常，0 错误 |

交付截图（`prototype/screenshots/`，`phase26-` 前缀，未覆盖任何旧证据）：

| 文件 | 内容 |
| --- | --- |
| `phase26-dark-all-off.png` | 深色 6 开关全 OFF（深灰轨道+浅灰滑块+零蓝残留） |
| `phase26-dark-all-on.png` | 深色 6 开关全 ON（蓝轨道+白滑块右端，Chromium 完整态） |
| `phase26-dark-on-context.png` | 深色 ON 上下文（面板+玻璃同框） |
| `phase26-light-all-on.png` / `phase26-light-all-off.png` | 浅色对照 |
| `phase26-focus-ring.png` | 键盘焦点环 |
| `phase26-firefox-tab-focus.png` | Firefox 真实 Tab 焦点 |
| `prototype/recordings/phase26-toggle-demo.webm` | 实际点击切换录屏（深色逐个 OFF→ON→切浅色→OFF，含滑块位移+颜色同步过渡） |

## 四、已知边界

- 录屏为 Chromium headless（1280×800）；开关为纯 CSS 渲染，无引擎差异，Edge/Firefox 已用断言+截图覆盖
- `:focus-visible` 在 programmatic focus 下 Firefox 不激活（引擎差异），真实键盘 Tab 路径已单独实测通过
- Safari/iPhone 仍未真机测试（本轮改动为纯 CSS 变量与伪类，无平台特有 API，风险低但如实标注）
- 深色 ON 蓝 `#2E8BFF` 为初始值，如需与主题 accent 统一可后续微调

## 五、验收要点

不看文字仅看开关：深色 OFF = 深灰轨道+浅灰滑块在左；深色 ON = 蓝色轨道+白滑块在右——颜色与位置双重反馈，一瞬间可辨。B5 深色环境材质与 Phase 2.5 全部视觉成果未动。

已停止，等待验收，不进入 Phase 3。
