# LIQUID_GLASS_MOTION_SPEC.md — 动效交互规范

> 对应任务书第四、五章。原则：**动效是玻璃光学状态的变化，不是普通淡入淡出**；所有动效只走 transform/opacity/clip-path（导航形变见例外条款）；所有时间参数引用 DESIGN_SYSTEM 的 motion tokens。
> 状态：第一阶段规范（未实施）。

---

## 1. 全局运动系统

| Token | 值 | 用途 |
| --- | --- | --- |
| `--g-dur-fast` | 150ms | 镜面光衰减、tooltip、按下回弹起点 |
| `--g-dur-base` | 280ms | hover 上浮、选中迁移、导航形变 |
| `--g-dur-slow` | 520ms | 玻璃入场光学变化、模态开合 |

| Easing | 曲线 | 用途 |
| --- | --- | --- |
| `--g-ease-std` | cubic-bezier(.2,.6,.2,1) | 常规进出 |
| `--g-ease-spring` | cubic-bezier(.34,1.56,.64,1) | 磁吸回弹、按压释放、pill 落位 |
| `--g-ease-exit` | cubic-bezier(.4,0,.7,.2) | 消失/收缩 |

Stagger 规则：同组元素依次进场，步长 70ms，同屏 stagger 总时长 ≤ 480ms（超出则并行）。

## 2. A — 页面进入动画

时序表（首次加载，`document.fonts.ready` 或 load 后加 `.is-live`）：

| 时刻 | 对象 | 效果 |
| --- | --- | --- |
| 0ms | `.bg-scene` | opacity 0→1（600ms std），光斑从 scale .96→1 缓释 |
| 120ms | `.site-header` | translateY(-12px)→0 + blur 材质由 Tinted→Regular（背景透明度过渡 280ms；blur 插值仅 Chromium，其余瞬切） |
| 180ms | `.hero .eyebrow` | opacity+translateY(14px)→0，240ms |
| 260ms | `h1` | 分两层：文字块 → clip-path inset(0 0 100% 0)→inset(0)（420ms std）；`.dot` 在 480ms 处 spring 弹出 scale .4→1 |
| 340ms | `.hero-headline` / `.hero-desc` | 依次 opacity+translateY，步长 80ms |
| 420ms | `.hero-actions` 按钮 | 依次（步长 70ms）：scale .92→1 + 镜面光从中心闪现一次（`.g-spec` opacity 0→.6→0） |
| 500ms | `.hero-visual` 头像环 | scale .9→1 spring + 环上高光角随入场旋转 20°→0 |
| 560ms | `.status-card`（玻璃） | 光学入场：**自身** opacity 0→1、内部 tint 由 .5→.22（300ms）、折射 scale 0→.45（仅 Chromium） |
| 640ms | `.stats`（玻璃） | 同上光学入场 |
| 之后 | 各 section 组件 | 滚动触发（见 C-2），不与首屏序列竞争 |

硬规则：玻璃元素的 opacity/tint 动画只施加在**玻璃元素自身**；祖先链禁止 opacity 过渡（Backdrop Root 约束，见 TECHNICAL_PLAN 3.1）。

## 3. B — 鼠标交互（桌面，`pointer: fine`）

### B-1 背景光线跟随
- 全局一个 `.cursor-glow`（fixed、`will-change: transform`、blur 40px 的品牌色光斑、mix-blend-mode: soft-light）。
- pointermove（passive）→ rAF 内 `translate3d`，lerp 系数 0.12（跟随有"液体拖拽感"）。离开窗口：opacity→0。

### B-2 玻璃镜面高光跟随
- 见 TECHNICAL_PLAN 3.3。光点直径 `--g-spec-size`（160px），到玻璃边缘 24px 内开始衰减，180ms 内 opacity→0 平滑恢复。
- 多层玻璃连续性：`.site-header` 与其下拉、同屏多卡片共享同一次 pointermove 计算（单 rAF 批处理），视觉上光"穿过"多层玻璃。

### B-3 Hover 上浮
- GlassCard：translateY(-4px) + shadow z2→z3 + 品牌 glow 淡入 + tint 降一档（更通透），280ms std；离开反向 200ms exit。
- 禁止 scale > 1.02（避免"贴纸感"）。

### B-4 磁吸（GlassButton/GlassDock 项）
- 感应半径 R = 组件对角线 × 0.6；进入后位移 = 指针相对中心向量 × 0.18，**限幅 6px**，rAF lerp 0.18。
- 指针离开或超出 R：回弹 `--g-dur-base` + spring。
- 键盘 focus 不触发磁吸（不影响可达性）。

### B-5 点击物理压缩
- `:active`：scale 0.96 + shadow z 降级 + 镜面光增亮 ×1.4，90ms ease-std（快速下沉）。
- 释放：scale 1 + spring（含 1.56 过冲），220ms；若为玻璃按钮，折射 scale 瞬时 +0.1 后回落（Chromium）。

## 4. C — 滚动交互

### C-1 导航形变（收缩/扩展）
- 触发：scrollY 增长且 > 24px → `.nav-condensed`；回滚到顶或向上滚动幅度 > 48px → 移除。
- 收缩态：高 72→56px、字号 −1px、tint Regular→Tinted、阴影 z1→z2、blur 2→3 档。
- 过渡：height/padding/background/shadow 280ms std；blur 插值仅 Chromium，Safari 瞬切（已知限制，如实标注）。**不用 filter 动画方案**（避免每帧重绘）。

### C-2 内容分层进场
- reveal 保留 IntersectionObserver，升级：组内 stagger 70ms；玻璃成员走"光学入场"（第 2 节）；非玻璃成员走 opacity+translateY。
- 只进一次（unobserve），减少滚动期开销。

### C-3 背景轻微视差（可选项，待确认）
- 仅背景层：`translateY(scrollY × -0.04)`（幅度 4%，rAF+passive 合并）。
- **注意**：用户此前已明确要求撤掉零部件视差。本项与"电子元件视差滚动"无关，是 iOS 27 式的整景微漂；是否启用由用户在 Phase 2 前确认，默认随 reduced-motion 关闭。

### C-4 区块连续过渡
- 相邻区块间不加分隔实线；用 `section-muted` 半透明渐变（现状）+ 玻璃卡片 tint 随所处背景档位自动变化，保持"同一块玻璃滚过不同光"的连续感。

## 5. D — Liquid Glass 动态（核心）

| 编号 | 效果 | 实现要点 |
| --- | --- | --- |
| D-1 | 高光跟随交互位置 | B-2 方案；光点为独立 overlay，transform 驱动，**禁止** background-position 动画（当前 P0 问题将在合并时移除） |
| D-2 | 边缘亮度动态 | Fresnel 渐变环角度 = 常量 135°；滚动时按玻璃在视口位置对 `--g-edge-light` 透明度做 0.9↔0.55 缓动（仅 opacity 类变量切换，两个预置态插值，不逐帧写变量） |
| D-3 | 背景折射 | TECHNICAL_PLAN 3.2：SDF 边缘带位移；入场/按压时 scale 插值产生"光学呼吸" |
| D-4 | 玻璃出现光学变化 | 第 2 节光学入场：tint 深→浅、blur 档位瞬切（Chromium 插值）、自身 opacity、折射 scale 0→目标 |
| D-5 | 导航形变 | C-1 |
| D-6 | 选中状态平滑迁移 | `.nav-pill`（绝对定位胶囊）用 FLIP：IntersectionObserver 选中新 section → 测量目标链接 offsetLeft/width → `transform: translateX()+scaleX()` 280ms spring；窗口 resize 重测；无 JS 退化为文字色 |
| D-7 | 多层玻璃连续运动 | header 与下拉、卡片组共享同一指针状态机（单 rAF）；下拉展开时继承 header 的 tint 档并逐项 stagger 下落（每项 60ms，translateY(-8)→0） |

## 6. E — 移动端（`pointer: coarse`）

| 项 | 规范 |
| --- | --- |
| 触摸反馈 | 触点即镜面光：`touchstart/touchmove`（passive）驱动最近玻璃组件的 `.g-spec`，180ms 衰减；不跟随持续拖动全程，仅 300ms 内有效 |
| 按压替代 hover | `:active` scale 0.97 + tint 深一档（触摸需要更强状态反馈） |
| 导航悬浮 | ≤600px 提供候选方案 GlassDock：底部居中悬浮胶囊（Clear 材质、blur 1 档、胶囊折射），顶部 header 收缩为纯 brand 行；是否采用 Phase 2 由用户拍板 |
| 滚动动画 | reveal 步长减半、幅度减半；形变阈值提高到 40px |
| 玻璃透明度 | 全站 tint 升一档（iOS 27 深色/户外逻辑同理：牺牲通透换可读） |
| 性能降档 | blur ≤12px、saturate 1.4、折射件仅保留 Dock/主按钮、`cursor-glow` 移除、`deviceMemory≤4` 时再降为 Tinted 实色边缘 |

禁止：把 hover 磁吸搬到触屏（指针语义不同）；把桌面镜面全程跟随搬到移动端（GPU + 分心）。

## 7. prefers-reduced-motion 映射表

| 动效 | 降级 |
| --- | --- |
| 进入编排 | 全部直呈（无过渡） |
| 镜面光/磁吸/光标光晕 | 不启用 |
| 导航形变 | 状态瞬切（无过渡） |
| 玻璃入场光学变化 | 直接终态 |
| reveal | opacity 直呈（≤200ms 或无） |
| 折射呼吸/扫光/光斑呼吸 | 停止 |
| 选中 pill 迁移 | 位置瞬移 |

## 8. 性能红线（每条都可被 Code Review 拒绝）

1. 禁止 `setInterval/setTimeout` 链驱动任何视觉。
2. 指针/滚动/resize 事件必须 passive 且合并进单一 rAF；每帧禁止 `getBoundingClientRect`（矩形缓存制）。
3. 动画属性白名单：transform、opacity、clip-path（导航 height/padding 例外，非每帧）。
4. 禁止动画 `background-position`、`filter`、`box-shadow`（预置两态切换可，连续插值不可）。
5. `will-change` 数量 ≤ 4，离开视口移除。
6. 任何新动效合并前必须在 DevTools Performance 录制：目标桌面 60fps 稳定、测试机 ≥55fps、滚动输入延迟 <100ms。

## 9. 验证清单预告（Phase 6 执行口径）

每个动效交付：代码位置（文件+选择器）· 触发步骤 · 静态截图 · 录屏/GIF · 实测帧率 · 已知限制（浏览器差异如实标注：iOS 全系无真折射、Safari blur 不插值等）。截图不作为动效已实现的证据，录屏为准。
