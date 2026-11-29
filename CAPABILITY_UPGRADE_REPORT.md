# WorkBuddy 能力升级报告（Skills 体系 · 2026-11-29）

起因：WenJaper 液态玻璃移植任务暴露三个根问题——**未理解原项目就搬运、未做场景判断就全量引入、未做视觉验证就当完成**。本报告覆盖四个阶段：能力审计、Skills 创建、规则与机制建立、反例能力测试。

---

## 1. 原有 Skills 能力审计

实际读取了 10 个用户级 Skills 的 SKILL.md（非假设）：

| Skill | 实际能力 | 与本次缺口的关联 | 审计结论 |
|---|---|---|---|
| skill-creator | 按三段式规范创建/校验/打包 Skills（init/validate/package 脚本齐全） | 是本次建设的执行工具 | ✅ 可用，已实测 |
| self-improvement (v3.0.24) | `.learnings/` 记录 LEARNINGS/ERRORS/FEATURE_REQUESTS；晋升机制（CLAUDE.md/AGENTS.md）；技能抽取工作流 | 提供反馈循环的**记录骨架**，但循环后半段（规则→反例测试→验证→确认更新）缺失 | ⚠️ 骨架可用，循环需补建（已补，见 §3 Phase 3 产物） |
| find-skills (v1.7.0) | 六层技能发现（官方内置/本地/SkillHub/虾评/GitHub/缓存） | 发现能力 OK，但"发现了该不该用"无判断机制 | ⚠️ 与 context-first-engineering 配对使用才完整 |
| proactive-agent (v3.1.0) | WAL 协议、工作缓冲、安全加固、"Verify Implementation, Not Intent" | 原则正确但偏记忆/连续性；无前端/验收专用流程 | ⚠️ 其"验证机制而非意图"原则已吸收进 Skill C |
| ai-ppt / crawl4ai / firecrawl / office-doc-suite / humanizer / workbuddy-docx | 内容与办公类 | 无关 | 无缺口 |
| **官方内置 Skills 全表**（sheetagent/pptx/docx/pdf/cloud-service/mini-program 等 20+） | 均为垂直办公/开发类 | **无任何前端视觉、代码审查、浏览器测试类 Skill** | ❌ 关键缺口 |

**审计发现的关键事实**：
- 环境中**不存在** Browser/Playwright MCP 类 Skill——但本地 Node + Playwright（`~/.workbuddy/tools/labtest/`）实际可用。工具在、Skill 不在，导致"怎么验证视觉"从未被制度化。
- 已安装 ≠ 会正确调用：self-improvement 在液态玻璃任务全程未被触发（用户纠错后本应记录，实际到本次升级才补记）。

## 2. GitHub 候选 Skills 对比和取舍

逐仓库核实（SKILL.md 原文、依赖、许可证、平台兼容性），**未批量安装任何仓库**：

| 仓库 | 许可证 | WorkBuddy 兼容性 | 取舍 |
|---|---|---|---|
| spockwangs/agent-skills | MIT | ✅ 明确支持 `.workbuddy/skills/`，标准 SKILL.md 格式 | **不整体安装**（17 个 skill 多数无关：daily-news、elementary-math 等）。提取概念：grill 拷问式需求澄清、propose→design→implement 阶段边界、code-review 双轴分离只读审查。已融入 Skill A 门禁 1/3 与独立性原则 |
| PracticalSwan/agent-skills | MIT | ✅ 标准 SKILL.md（251 个 skill 的目录） | **只提取 frontend-design 单技能方法论**：六类产品视觉模式路由、决策权重表、WCAG 2.2 AA 硬门槛、七步验证协议、压力测试。已融入 Skill B/C（保留出处与许可证标注）。安装 251 个 skill 会污染触发空间 |
| pbakaus/impeccable | Apache-2.0 | ❌ **不兼容**：核心是 Rust 引擎二进制（npx 下载 + 校验和执行），支持 20+ 工具但无 WorkBuddy 适配器 | **不安装**。提取概念：critique 评分式审查、audit 的 P0-P3 分级、distill"移除页面不需要的"、62 条反 AI 模板规则（Inter 滥用/紫蓝渐变/卡片套卡片/灰字彩底）。规则理念已写入 Skill B 的 design-mode-router 参考 |
| ytvee-dev/webdev-agent-kit | Apache-2.0 | ⚠️ 部分：面向 Codex/Claude/Cursor/OpenCode；frontend-visual-qa 依赖 Browser/Playwright MCP——**WorkBuddy 当前未安装任何 Browser MCP** | **不安装**。提取 visual-qa 方法论（渲染验证 ≠ 源码检查、证据分级、"没有浏览器只能查源码不能确认渲染"）融入 Skill C |
| NVIDIA/skillspector | Apache-2.0 | ✅ 独立 Python 工具（pip），可作安装前守门员 | **不预先安装**（遵守最小改动边界），但已探测：Python 3.13.14 + pip 26.1.2，skillspector 2.13.7 可安装。其 17 类风险分类已内化为 Skill A 的 `references/security-vetting.md` 人工走查清单，条目标注"有 pip 环境时优先工具实测" |

取舍总原则：**提取方法论，不搬运行时**；一切以"不污染 WorkBuddy 触发空间、不引入不可用依赖"为界。

## 3. 新建 Skills 完整目录

三个新 Skills 均通过 skill-creator 官方校验器（`quick_validate.py` → "Skill is valid!"）：

```
~/.workbuddy/skills/
├── context-first-engineering/          （Skill A · 通用决策）
│   ├── SKILL.md                        五门禁：任务定义/现状审计/信息分类/决策评估/范围授权 + 提问纪律 + DoD
│   └── references/
│       ├── security-vetting.md         第三方引入安全走查（借鉴 skillspector 17 类）
│       └── wenjaper-case.md            起源案例复盘（三根问题→三门禁）
├── adaptive-frontend-integration/      （Skill B · 组件适配判断）
│   ├── SKILL.md                        host-first 画像 → 组件画像 → 四判断 → 决策表 → 实现纪律 → 移交验收
│   └── references/
│       ├── decision-table-template.md  决策表/范围声明/风险回滚模板 + 视觉匹配自查
│       ├── case-gooseglass.md          GooseHyperGlass 引入的组件级回放（Siri Wave = 应然 Reject）
│       └── design-mode-router.md       六类产品视觉模式路由 + 决策权重表 + 硬门槛（源自 PracticalSwan/frontend-design，MIT）
└── evidence-based-visual-qa/           （Skill C · 独立验收）
    ├── SKILL.md                        证据分级 E1-E4 + 七步验收协议 + 独立性规则 + 工具现实声明
    └── references/
        └── checklist-rendered.md       逐检查面清单 + 压力测试协议 + 本机实测五大陷阱
```

配套产物（Phase 3）：
- `~/.workbuddy/AGENT_WORK_PRINCIPLES.md` — 六条通用准则 + 受控反馈循环定义 + 变更规则
- `WenJasper/PROJECT_DESIGN_CONTRACT.md` — 项目设计契约（B 材料参数/导航唯一折射/移动端降级/内容实色/背景保留/Siri Wave 永久移除/不搬 prototype/效果须证价值 + 变更流程与版本记录）
- `WenJasper/.learnings/LEARNINGS.md` — 反馈循环首轮闭环：三条 critical 条目（LRN-20261129-001/002/003），每条含根因→规则→反例测试关联→Skill 关联

## 4. 触发条件、职责与依赖（边界划分）

| | Skill A | Skill B | Skill C |
|---|---|---|---|
| **阶段** | 动手前 | 设计与实现中 | 完成声明前 |
| **触发** | 复杂任务/改不熟悉代码/引入第三方/需求模糊/全局词（优化、重构、迁移、参照） | 参照组件库/UI 库/Demo/其他网站；新增视觉效果；"参考库有要不要加" | 视觉改动收尾/用户要验收/修复后复测/提交推送前 |
| **职责** | 理解与规划门禁；范围与授权控制 | 组件四判断与迁移纪律 | 独立取证与缺陷判定 |
| **关键输出** | 成功标准 + 信息分类 + 决策评估 | 组件决策表 + 范围声明 + 风险回滚 | 分级验收报告 + 缺陷单 |
| **依赖** | 无外部依赖；安全走查可选 skillspector（pip） | 读契约文件；验收移交 Skill C | Playwright（本地已具备）+ ViewImage；无 Browser MCP（如实声明） |
| **防重叠设计** | B 的第 1 步（host-first）就是 A 的门禁 2 在前端场景的特化，B 明确引用契约优先级 | B 第 6 步明确"实现者自己的判断不算验收"，强制交接 C | C 的独立性规则拒绝采信实现者（含 A/B 阶段）的自我评价 |

调用链约定：A 规划 → B 决策组件 → C 验收；C 是唯一能宣布"完成"的角色。

## 5. 安装状态及兼容性证据

| 项 | 状态 | 证据 |
|---|---|---|
| Skill A/B/C 安装 | ✅ 用户级已安装 | `~/.workbuddy/skills/` 目录树（§3）；`quick_validate.py` 三个全过 "Skill is valid!" |
| Frontmatter 规范 | ✅ | 经历一次真实校验失败修正（描述含尖括号被校验器拦截 → 修正后通过）——校验器真实生效的证据 |
| skill-creator 打包能力 | ✅ | package_skill.py 对 Skill A 完整打包成功 |
| Playwright 视觉验证 | ✅ 可用 | `node -e "require('playwright')"` 通过；此前会话已实际驱动 Chromium/Firefox/Edge |
| skillspector | ⚠️ 可装未装 | pip index 探测到 2.13.7；按最小改动边界未安装，人工走查清单已内嵌 Skill A |
| impeccable Rust 引擎 | ❌ 未采用 | 无 WorkBuddy 适配器，需二进制下载；已声明并放弃，方法论文本化保留 |
| Browser MCP | ❌ 未安装 | 全环境扫描无 browser-use 类 Skill/插件；Skill C 中如实标注，不做假承诺 |
| 反馈循环 | ✅ 首轮闭环完成 | `.learnings/LEARNINGS.md` 三条目 + 六条准则 + 契约落盘 |

## 6. 六个反例测试结果

测试方式：**走真实 Skill 链**——每个案例找出错误方案会在哪一步被哪个条款拦截，而不是写漂亮解释。

### 测试 1：组件库提供 10 个组件，项目只需要 1 个
- **错误决策**：把 4-5 个"看起来都能用"的全接入（液态玻璃任务实际发生：10+ mode 接入 4 个）。
- **拦截点**：Skill B 第 3 步否决项第 1 条"参考库 demo 有的就加 → 至少 Reject/Defer" + 第 4 步决策表必须逐组件给出理由。错误方案在决策表阶段即无法给出 Siri Wave 类组件的任务支撑理由。
- **正确决策**：只 Adopt 那 1 个功能被任务需要的；其余逐个 Reject/Defer 并在决策表列明理由，交用户过目。
- **验收标准**：决策表覆盖全部 10 个候选（无一遗漏）；每个 Adopt 行有任务依据；引入数 = 需要数。
- **判定：通过**（该链路在 GooseHyperGlass 复盘 reference 中已实演：4 个组件里 Siri Wave 被标 Reject）。

### 测试 2：新组件视觉效果很好，却破坏了原网站背景
- **错误决策**：接受组件 demo 默认壁纸/深色底假设，让它"自带好看"；或用叠加更多特效修补。
- **拦截点**：Skill B 第 5 步"参数对齐原站（从画像推导）" + 视觉匹配自查第 1 条"玻璃背后是真实页面背景，不是 demo 假设的深色底"；Skill B 第 6 步明确"视觉不匹配 → 调整 → 简化 → 移除"的顺序，禁止叠加特效补救。
- **正确决策**：Adapt——改壁纸取样为真实背景快照、调整 tint/blur 对齐 B 材料参数；改不动 → Reject。
- **验收标准**：E3 截图中组件折射取样对象是真实背景；组件视觉 token（圆角/主色）与原站一致；E4 目检确认不突兀。
- **判定：通过**。

### 测试 3：桌面端适合的效果在移动端造成性能和交互问题
- **错误决策**：桌面验收通过就算完成；移动端"大概也能跑"。
- **拦截点**：Skill B 第 5 步"响应式逐端决策，移动端降级策略显式写明"；Skill C 协议第 2 步强制双端覆盖 + 交互实测含移动 viewport；契约 §2 已固化"移动端关闭折射、blur 12px"。
- **正确决策**：移动端 Defer 或降级（关折射、减 blur、停动画）；写明降级条件与参数。
- **验收标准**：390px 宽截图 + 触控目标 ≥44px 检查 + 移动端降级路径实测；桌面结论不外推到移动端。
- **判定：通过**（契约条款即来自此场景的真实教训）。

### 测试 4：一个非常炫酷的动画没有实际功能价值
- **错误决策**："效果炫"即引入（Siri Wave 实际发生）。
- **拦截点**：Skill B 否决项第 4 条"效果炫酷但用户没提、任务不支撑" + 四判断标准的 Adopt 要求"功能本项目需要"；Skill A 门禁 1 要求定义成功标准——纯装饰动画无法进入任何成功标准。
- **正确决策**：Reject；若用户坚持，执行但记录在案（决策表保留 Reject 建议）。
- **验收标准**：决策表该行标注 Reject + 理由；如被覆盖引入，契约/LEARNINGS 留痕。
- **判定：通过**（"Siri Wave 永久移除"已写入契约 §4，是同类错误的最强隔离）。

### 测试 5：原项目已有成熟实现，新库只是另一种写法
- **错误决策**：为"统一技术栈/新工具更强"整体替换本地实现（液态玻璃任务对五轮验收成果的实际推翻）。
- **拦截点**：Skill B 否决项第 3 条"已有成熟实现，仅为另一种写法而替换"；准则二"已验收成果是资产，推翻需收益论证"；Skill A 门禁 4 替代方案问句"更小的改动能否达成同样目标"。
- **正确决策**：默认保留现有实现；新库仅在证明明确收益（性能/可访问性/维护成本实质改善）且用户确认后才替换，且范围限定在问题部位。
- **验收标准**：替换前存在书面收益论证 + 用户确认；改动范围声明不含"顺手重写"项。
- **判定：通过**（wenjaper-case.md 已把本案固化为反模式 #1）。

### 测试 6：源码和自动化测试通过，但浏览器实际渲染仍有视觉缺陷
- **错误决策**：断言全绿即宣布完成（液态玻璃任务实际发生）。
- **拦截点**：Skill C 证据分级——E1/E2 不得作为验收结论；七步协议第 3 步逐检查面目检 + 第 6 步判定必须标证据等级；独立性规则把实现者的"测试通过"视为未证实。
- **正确决策**：补 E3 双端截图 + E4 目检；发现缺陷 → 缺陷单（P 级/证据/范围/建议）→ 修复 → 复测失败项与相邻项。
- **验收标准**：每个"完成"声明附分级验收报告；无 E3/E4 证据的项标注 UNTESTED 而非 PASS。
- **判定：通过**（checklist-rendered.md 的"已知陷阱"第 3 条——像素 diff 与背景频率——正是本案的实测沉淀）。

**六项全部通过判定。** 诚实说明：这是**推演式自测**（走查 Skill 链找拦截点），非线上事故实战；真实效力需下一阶段在 WenJaper 修复中验证（§8）。

## 7. 尚未解决的能力缺口

1. **Browser MCP 缺失**：无浏览器交互类 MCP/插件，真机触屏、Safari/iOS 渲染仍无法覆盖。Skill C 已如实标注 UNTESTED 机制，但覆盖面缺口存在。
2. **skillspector 未实际安装**：安全走查目前依赖人工清单；未经过一次真实工具扫描验证清单完备性。
3. **推演式自测的局限**：六个反例是链路走查，没有构造真实"错误方案出现"的红队场景；判断力在真实压力下（如用户明确说"我就是要全部加上"）的表现待实战检验。
4. **反馈循环未经历第二轮**：循环规则已建立、首轮闭环完成，但"规则→反例→验证→更新"的完整迭代尚无第二次运行数据。
5. **impeccable 的确定性反模板检测**（62 条规则引擎）只有理念没有实现——本环境无可运行的等效工具，AI slop 检测仍靠人工目检。
6. **用户覆盖路径**：用户显式要求做被 Reject 的事项时，流程是"执行但留痕"，尚无更结构化的异议升级机制。

## 8. 下一阶段：应用到 WenJaper 网站修复

按用户指令边界，本轮未动任何网站代码。修复时的执行顺序：

1. **Skill A 门禁 2**：只读审计当前站点（HEAD 处于组件化版本 6ef54d6），对照 PROJECT_DESIGN_CONTRACT.md 逐条列出违反项（预期重点：Siri Wave 组件移除、导航折射唯一性、移动端降级参数、内容层实色复核）。
2. **Skill B**：对现有 4 个组件重新过四判断——预期结论：导航 Adopt（已适配）、按钮组 Adopt、主题开关 Defer→Adapt（重建可靠性需复验）、Siri Wave **Reject→移除**；输出决策表交用户确认后才动代码。
3. **Skill C**：修复后按七步协议独立验收：双端截图 + 与 9389e01（Phase 3b 悬浮胶囊版）视觉基线对照 + 主题往返/滚动/触控实测 + 控制台与 WebGL 生命周期检查 + UNTESTED 项（Safari/iOS）如实标注。
4. **验收通过 + 用户确认**后提交推送；过程遵循准则六（范围 = 用户授权的修复项，不夹带）。
5. **反馈循环第二轮**：修复中发现的新问题按 LEARNINGS 格式记录，Recurring-Count ≥3 的模式按晋升规则并入 AGENT_WORK_PRINCIPLES.md。

---

**核心验收标准回应**：本次升级的可证明成果不是"创建了三个 Skill"，而是建立了错误方案的**前置拦截结构**——五个门禁、七个否决项、四级证据分级、一条独立验收链。六个反例测试展示的拦截点就是"学会判断什么不应该做"的机制化形态。
