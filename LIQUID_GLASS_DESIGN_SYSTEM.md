# LIQUID_GLASS_DESIGN_SYSTEM.md — Liquid Glass 视觉规范

> 依据：Apple Human Interface Guidelines 的 Liquid Glass 章节精神 + iOS 27 的三项可读性修正（复杂背景扩散增强、边缘暗化增强分离、高光反射增亮）+ 透明度无级调节（Clear ↔ Tinted）。
> 状态：第一阶段视觉规范（未实施）。所有取值为建议初值，Phase 2 原型验证后允许微调，但**语义与分级结构不允许随意增删**。

---

## 0. 设计原则

1. **玻璃是光学层，不是配色层**：玻璃不自带颜色，它"透出 + 扭曲 + 反光"背后的世界。
2. **中心不扭，边缘才弯**：真玻璃中心平整，只有边缘带发生径向折射。任何整面扭曲都被视为缺陷。
3. **可读性高于真实感**：任何玻璃下方承载正文时，透明度自动升档（更浑浊），这是 iOS 27 修正的核心。
4. **光有方向**：硬高光左上/右下强度不对称，让"光源方向"可被读出。
5. **动效是光学的延续**：出现、悬停、按压都是玻璃的"光学状态变化"，不是普通缩放淡入。

## 1. Design Tokens 总表（CSS Custom Properties 规划）

```css
:root {
  /* Transparency —— 三级材质 */
  --g-tint-clear:    rgba(255,255,255,.08);   /* Clear：近全透，仅用于悬浮小件 */
  --g-tint-regular:  rgba(255,255,255,.22);   /* Regular：默认材质 */
  --g-tint-tinted:   rgba(255,255,255,.46);   /* Tinted：文字密集/强可读场景 */
  --g-tint-dark:     rgba(24,26,34,.42);      /* 深色模式底 */

  /* Background Diffusion —— 扩散分档 */
  --g-blur-1: 8px;    /* 小件：按钮/胶囊/tooltip */
  --g-blur-2: 12px;   /* 卡片/面板（默认档） */
  --g-blur-3: 16px;   /* 导航（上限，不再加大） */
  --g-sat: 1.7;       /* saturate 统一值 */
  --g-sat-mobile: 1.4;

  /* Border / Highlight / Fresnel */
  --g-edge-light:  rgba(255,255,255,.9);    /* 受光侧硬高光 */
  --g-edge-light2: rgba(255,255,255,.55);   /* 背光侧硬高光（不对称） */
  --g-edge-dark:   rgba(15,23,42,.14);      /* iOS27 边缘暗化（内缘） */
  --g-border:      rgba(255,255,255,.32);

  /* Specular */
  --g-spec-color: rgba(255,255,255,.5);
  --g-spec-size: 160px;

  /* Shadow / Depth */
  --g-shadow-1: 0 4px 16px rgba(15,23,42,.10);
  --g-shadow-2: 0 12px 32px rgba(15,23,42,.12);
  --g-shadow-3: 0 24px 64px rgba(15,23,42,.16);
  --g-glow: 0 20px 48px rgba(79,70,229,.18); /* hover 品牌光晕 */

  /* Refraction */
  --g-refract-scale: .45;      /* objectBoundingBox 口径 */
  --g-refract-blur: 6px;       /* 折射层自带轻 blur */

  /* Radius —— 语义阶梯 */
  --g-r-pill: 999px;   /* 胶囊：按钮/徽章/dock */
  --g-r-sm: 10px;      /* tooltip/小控件 */
  --g-r-md: 16px;      /* 卡片 */
  --g-r-lg: 24px;      /* 面板 */
  --g-r-xl: 32px;      /* 模态/英雄面板 */

  /* Motion */
  --g-dur-fast: 150ms;  --g-dur-base: 280ms;  --g-dur-slow: 520ms;
  --g-ease-std:    cubic-bezier(.2,.6,.2,1);
  --g-ease-spring: cubic-bezier(.34,1.56,.64,1);
  --g-ease-exit:   cubic-bezier(.4,0,.7,.2);
}
```

明暗自适应：优先 `light-dark()`（Chromium 123+/Safari 17.5+/Firefox 120+），并保留 `@media (prefers-color-scheme: dark)` 双写兜底；深色模式按 iOS 27 行为**自动降低透明度**（tint 加深、blur 降一档）。

## 2. Transparency —— 三级材质

| 级别 | 底色 | 适用 | 约束 |
| --- | --- | --- | --- |
| **Clear** | 8% 白 | 悬浮小件：Dock、Tooltip、FAB、扫光装饰 | 下方必须是低频背景（光斑/渐变），禁止压正文 |
| **Regular** | 22% 白 | 导航、卡片、按钮、状态徽章 | 默认档 |
| **Tinted** | 46% 白 | 文字密集面板、深色背景上的玻璃、无障碍"降低透明度"命中时 | 正文承载区必须使用本档或实色 |

无障碍映射：`prefers-reduced-transparency: reduce` → 全部升为 Tinted/实色；`prefers-contrast: more` → 边缘暗化与描边加强。

## 3. Background Diffusion —— 动态扩散规则

不做固定 blur，按"组件尺寸 × 背景复杂度"二维定档：

| 组件 | 静态背景（渐变/光斑） | 高频背景（走线/图片） |
| --- | --- | --- |
| 小件（≤56px 高） | blur 1 档（8px） | blur 1 档 + tint 升 Regular |
| 卡片（≤480px 宽） | blur 2 档（12px） | blur 2 档 + tint 升 Regular |
| 面板/导航 | blur 3 档（16px，上限） | blur 3 档 + tint 升 Tinted |

硬性规则：**任何 blur 不超过 16px**（研究结论：12px 以上人眼无细节增益，只伤文字边缘并成倍增加采样成本）；正文文字必须落在 Tinted 档或玻璃内衬实色底上。

## 4. Refraction —— 折射规范

| 模式 | 位移图 | 用途 |
| --- | --- | --- |
| **边缘带折射**（Apple 观感） | SDF 圆角矩形有向距离场：中心位移=0，边缘带沿法线向外挤 | 按钮、胶囊、徽章、状态卡、Dock（面积 ≤ ~140×56px） |
| **整面轻折射** | 当前 feTurbulence 方案的残余用途 | 仅限无文字的装饰层；默认**不使用** |

参数档位（objectBoundingBox 口径）：scale 0.3（微弱）/ 0.45（默认）/ 0.8（英雄元素上限）；>1.4 会读作"碎裂"。折射层自带 blur ≤ 6px。**禁止**用于：导航条、全宽面板、含正文文字的卡片。兼容性：仅 Chromium；Safari/Firefox 静默丢弃且会让整条声明失效——因此**折射永远写成独立覆盖类**，基类必须是完整可用的 blur-only 声明（现状架构保留）。

## 5. Specular Highlights —— 镜面高光系统

四层光各司其职（缺一不可，这是"玻璃感"的骨架）：

| 层 | 实现 | 行为 |
| --- | --- | --- |
| 顶部高光 | `inset 0 1px 0 rgba(255,255,255,.95)` | 静态，模拟顶光 |
| 硬边高光 | `inset 1px 1px 0 0 rgba(255,255,255,.55)` + `inset -1px -1px 0 0 rgba(255,255,255,.66)`（**不对称**） | 静态，读出光源方向 |
| 软反光 | `inset 0 0 24px rgba(255,255,255,.14)` | 静态体积感 |
| 动态镜面 | 独立 overlay 元素：`radial-gradient(circle var(--g-spec-size) at var(--spec-x) var(--spec-y))` | **跟随指针/触摸**，rAF 合并更新，transform 驱动（见 MOTION_SPEC D-1） |
| 环境亮度 | 深色模式 spec 亮度 ×0.6、尺寸 ×1.4；滚动进入"深色区块"时同规则 | CSS media + section 标记类 |

## 6. Fresnel Edge —— 边缘光照

玻璃边缘 = 受光环 + 暗化内缘（iOS 27 修正）：

1. 渐变描边环：1px 圆锥/线性渐变（135°：亮 → 5% → 亮），`mask-composite: exclude` 只留 1px 环。
2. 内缘暗线：`inset 0 0 0 1px var(--g-edge-dark)`，在玻璃内沿一圈极细暗线，把玻璃从背景上"切"出来。
3. 底部聚光：折射边缘带在玻璃下缘形成一圈亮带（折射层自然产生），不强加 CSS。
4. 落影方向与光源一致：阴影偏 Y 正向，禁止居中黑晕。

## 7. Depth —— 空间层次

| 层 | 成员 | 阴影 | 玻璃档 |
| --- | --- | --- | --- |
| z0 背景 | bg-scene | 无 | — |
| z1 内容 | 正文/区块标题 | 无玻璃 | — |
| z2 卡片 | 技能卡/作品卡/统计 | shadow-1 | Regular |
| z3 悬浮 | 导航、状态徽章、Dock、按钮 | shadow-2 + glow(hover) | Regular/Clear |
| z4 顶层 | 模态、Tooltip、回顶 | shadow-3 | Clear/Tinted |

规则：上层玻璃透明度更低、blur 更高、阴影更远；**相邻两层不允许同为 Clear**（避免"玻璃叠玻璃全透"）。

## 8. Geometry —— 圆角体系

| Token | 值 | 成员 |
| --- | --- | --- |
| `--g-r-pill` | 999px | 按钮、徽章、Dock、状态卡 |
| `--g-r-sm` | 10px | Tooltip、小徽章内衬 |
| `--g-r-md` | 16px | 技能卡、作品卡、统计卡 |
| `--g-r-lg` | 24px | 面板、导航下拉 |
| `--g-r-xl` | 32px | 模态、联系面板 |

规则：圆角与尺寸成正比（越大越圆）；嵌套玻璃的内层圆角 = 外层 − padding（同心圆角）；禁止同一视觉层级混用两个档位。

## 9. 组件规格卡（Glass Component System 预告）

| 组件 | 映射现状 | 材质 | 折射 | 特殊行为 |
| --- | --- | --- | --- | --- |
| GlassNavigation | `.site-header` | Regular，blur 3 档 | ✗（全宽禁折射） | 滚动收缩/扩展、选中 pill 迁移、下拉共享镜面光 |
| GlassButton | `.btn-ghost` / `.nav-cta` | Clear/Regular，blur 1 档 | ✓（胶囊位移图） | 磁吸、按压压缩 0.96、镜面跟随 |
| GlassCard | `.skill-grid li` / `.project-card` / `.stats` | Regular，blur 2 档 | ✗ | hover 上浮 + 光晕 + 镜面跟随 |
| GlassPanel | `.contact-card` | Tinted，blur 2 档 | ✗ | 静态为主，仅入场光学变化 |
| GlassModal | 未来（无现状） | Tinted，blur 3 档 | 边框带 ✓ | 打开=背景 blur+降饱和，关闭回弹 |
| GlassDock | 移动端导航候选 | Clear，blur 1 档 | ✓（胶囊） | 触摸高光、底部悬浮（Phase 2 确认是否采用） |
| GlassTooltip | 未来 | Clear，blur 1 档 | ✗ | 跟随指针，120ms 进 / 100ms 出 |

统一规则：所有组件只允许引用第 1 节 tokens，**禁止组件私写 blur/透明度/阴影字面量**。

## 10. 可访问性红线

1. 正文对比度 ≥ 4.5:1——任何玻璃组合不达标即升 Tinted/实色。
2. `prefers-reduced-motion: reduce` → 全部动效只剩 opacity（≤200ms）或直接呈现（详见 MOTION_SPEC 第 7 节映射表）。
3. `prefers-reduced-transparency`（支持的浏览器）→ Tinted 档强制。
4. 玻璃不承载语义：装饰光效层一律 `aria-hidden`。
5. 键盘可达：磁吸/镜面效果不改变 focus 顺序与 hit area。
