# 任务 3 · Liquid Glass 材质升级提案（只研究，未改正式材质）

> 状态：**等待 ChatGPT 审查**。本文档不修改 `PROJECT_DESIGN_CONTRACT.md`，正式材质代码零改动。
> 对比原型：`prototype/material-lab.html`（自包含实验页，不参与网站运行）。

## 一、现行材质盘点（实测代码值）

| 层 | 现值 | 来源 |
|---|---|---|
| tint | `0.24` 单层恒定（浅白 / 深 `rgba(24,27,36)`） | style.css L24/47 |
| blur / sat | `16px` / `1.6`（移动端 blur 12px、无折射） | L25/26/441 |
| 边缘高光 | 顶部受光渐变 `rgba(255,255,255,0.22)→0 @22%` + 1px border | `.glassy::before` |
| 底部遮蔽 | `inset 0 -10px 24px -18px var(--glass-occlusion)` | L119 |
| 折射 | SDF：strength 10（scale 20）、band≈24% min 边、角部 ×1.15、margin 48 | main.js（验收参数，本轮不动） |
| 深色模式 | 底色反相 + **与浅色共用同一份白顶光**（即"只反相"问题） | L47-49 |

## 二、参考来源与原始链接核对

| 参考 | 可得性 | 提取要点 |
|---|---|---|
| WWDC25-219 *Meet Liquid Glass* | ✅ 全文 | Regular/Clear 不可混用；tint 映射底层亮度；**变大=更厚材质（更深阴影、更明显 lensing、更柔散射）**；小元素明暗自动翻转；Scroll Edge Effects 溶解 |
| WWDC26-102 *Platforms State of the Union* | ⚠️ 仅标题页（视频正文不可抓取） | 无新增可引参数；列为参考存疑项 |
| Apple HIG Liquid Glass（经 `dickwu/apple-design-skill`，**历史原始参考**） | ✅ 已有本地知识 | 玻璃只上功能层、色彩预算、reduced-transparency 尊重 |
| GooseHyperGlassCDN（`glass.goose.cc.cd`，**历史原始参考**） | ✅ 已读（历史轮次） | WebGL 折射思路已由自研 SDF 吸收；按契约 §5 继续排除 CDN |
| Motion (motion.dev) | ✅ | 3.2kb mini、弹簧/滚动时间线；MIT 免费 |
| GSAP v3 | ✅ | CDN 可用、ScrollTrigger；核心免费 |
| Three.js | ✅ | 玻璃需 MeshPhysicalMaterial transmission + WebGL 场景 + envmap + 每帧渲染 |

## 三、Adopt / Adapt / Reject / Defer 决策表

| # | 方向 | 判断 | 机制（不引库） | 提案参数 | 来源 | 性能 |
|---|---|---|---|---|---|---|
| 1 | 厚度感 | **Adopt** | `.glassy::before` 升级为径向双层：中心更透、边缘微厚 | tint 中心 0.20 / 边缘 0.30；阴影 0.08→0.10 | WWDC25-219「变大=更厚」 | ≈0（静态渐变） |
| 2 | 折射 | **Adapt（微调）** | SDF band 加长，strength **不动** | band 24%→28%（弯光更绵长） | WWDC25-219 lensing | ≈0（同一位移图） |
| 3 | 环境反射 | **Adopt** | IO 观察页面分区（hero/skills/projects/contact），切换 `--glass-reflect` 顶光色调 token | 顶光渐变混入分区主色 10% | WWDC25-219 tint 映射底层 | ≈0（一次性回调） |
| 4 | 边缘棱线 | **Adopt** | `::after` + 对角 mask：左上强光棱线、右下渐弱；0.5px 内白线 | 棱线 `rgba(255,255,255,0.28)`，对角衰减 | HIG + impeccable 反模板（拒绝普通白边框） | ≈0 |
| 5 | 深色层次 | **Adopt** | 深色 token 独立化：顶光降密改冷相 | 深色顶光 0.22→`rgba(148,163,255,0.10)`；棱线 0.28→0.16 | WWDC25-219 明暗翻转 | ≈0 |
| 6 | Motion 库 | **Reject**（本轮）/ Defer | — | — | 需求已有 CSS 覆盖，引库违反最小改动 | — |
| 7 | GSAP | **Reject** | — | — | 滚动侦已用 IO，无需 ScrollTrigger | — |
| 8 | Three.js | **Reject** | — | — | 用户明示不为反射引 3D 场景；成本/收益严重失衡 | — |
| 9 | GooseHyperGlass CDN | **维持 Reject** | — | — | 契约 §5；思路已吸收 | — |

## 四、兼容与降级

- mask 棱线：Chromium/Safari/Firefox 均支持（`-webkit-mask` 前缀兼容）；不支持时退化为整圈细棱线（可接受降级）。
- 环境反射 IO 分区切换：无 IO 时退回静态白顶光（现况）。
- 移动端 / coarse：维持 blur 12px、无折射；新渐变层为纯 CSS 一并生效（无 JS 依赖）。
- `prefers-reduced-motion`：全局 0.01ms 规则继续兜底（方案无新增动画，仅过渡）。
- 折射算法与强度：**不动**（契约红线），仅 band 几何微调一项待批。

## 五、待 ChatGPT 决策项

1. 五项 Adopt 的参数是否按提案值进入正式材质（建议逐项灰度：1/4/5 先行，3 次之，2 最后）。
2. #2 折射 band 24%→28% 属折射几何改动，需明确批准。
3. 环境反射的分区色调采样点（hero 淡紫 / skills 冷灰 / projects 白 / contact 紫渐变）是否认可。
4. WWDC26-102 视频正文未获取——如需完整 SOP 内容需人工观看后补充。
