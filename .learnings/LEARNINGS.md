# Learnings

Corrections, insights, and knowledge gaps captured during development.

**Categories**: correction | insight | knowledge_gap | best_practice

反馈循环：问题记录 → 根因分析 → 提炼规则 → 建立反例测试 → 验证改进 → 经确认更新 Skill。禁止只写"下次注意"；每条必须包含规则条款与反例测试关联。

---

## [LRN-20261129-001] correction

**Logged**: 2026-11-29T00:30:00+08:00
**Priority**: critical
**Status**: resolved
**Area**: frontend

### Summary
未充分理解原项目就开始搬运第三方组件，推翻五轮验收成果。

### Details
液态玻璃任务中，用户给出 liquid-glass 组件库与两个 GitHub 仓库后，直接以新库为蓝本重写三个核心文件。原站自研 CSS+SDF 方案历经 Phase 1/2/2.5/2.6/3 五轮验收，其成果（B 材料参数、SDF 折射、双层降级、reveal-solid）被整体丢弃。根因：跳过现状审计门禁——没有回答"哪些是验收过的资产、哪些约束必须保留"。

### 提炼规则
1. 动手前完成现状审计（只读）：目录、视觉体系、git 状态、设计契约。（context-first-engineering 门禁 2）
2. 参照物是候选方案输入，不是标准答案。（AGENT_WORK_PRINCIPLES 准则一）
3. 推翻已验收成果必须先做收益论证并获用户确认。

### 验证改进
反例测试 #5（原项目已有成熟实现，新库只是另一种写法）应触发本规则 Reject。

### Metadata
- Source: user_feedback
- Related Files: C:/Users/32886/.workbuddy/skills/context-first-engineering/SKILL.md
- Tags: 搬运, 现状审计, 设计契约
- See Also: LRN-20261129-002, LRN-20261129-003

---

## [LRN-20261129-002] correction

**Logged**: 2026-11-29T00:31:00+08:00
**Priority**: critical
**Status**: resolved
**Area**: frontend

### Summary
未判断组件适配性就把组件库功能尽可能全部加入（含无功能价值的 Siri Wave）。

### Details
组件库提供 10+ mode，实际接入 4 个，选择标准是"看起来能用"而非"任务需要"。Siri 声波与个人网站内容零关联，纯装饰，占用联系区版面；事后用户明确要求永久移除。根因：没有逐组件四判断，"参考库提供该组件"被当作引入理由。

### 提炼规则
1. 每个候选组件独立过 Adopt/Adapt/Reject/Defer 四判断并输出决策表，先给用户确认。（adaptive-frontend-integration 第 3-4 步）
2. 纯装饰无任务支撑 → 一票 Reject。
3. 数量纪律：一次最多为一个新技术付一种成本。

### 验证改进
反例测试 #1（库有 10 个组件项目只需 1 个）、#4（炫酷动画无功能价值）应触发本规则；Siri Wave 场景已写入 PROJECT_DESIGN_CONTRACT.md §4 作为永久约束。

### Metadata
- Source: user_feedback
- Related Files: C:/Users/32886/.workbuddy/skills/adaptive-frontend-integration/SKILL.md
- Tags: 组件判断, 数量纪律, SiriWave
- See Also: LRN-20261129-001

---

## [LRN-20261129-003] correction

**Logged**: 2026-11-29T00:32:00+08:00
**Priority**: critical
**Status**: resolved
**Area**: frontend

### Summary
未充分验证视觉结果，把代码检查与自动化断言当成完成。

### Details
Playwright 断言全绿（组件挂载、事件、主题重建、上下文无泄漏）即宣布完成推送。截图仅确认"渲染无黑块"，未做修改前后对比、未对照原站视觉判断"是否更好"、未逐项目检布局/层级/折射。根因：混淆证据等级——E1/E2（源码/断言）被当成 E3/E4（渲染/目检）使用。

### 提炼规则
1. 声明完成的最低门槛：双端 E3 截图 + E4 目检 + 交互实测。（evidence-based-visual-qa 协议）
2. 结论必须标注证据等级；E1/E2 只能作辅助。
3. 未执行的测试不得标记 PASS；无法覆盖的环境显式标注 UNTESTED。

### 验证改进
反例测试 #6（源码与自动化通过但渲染有视觉缺陷）应触发本规则。

### Metadata
- Source: user_feedback
- Related Files: C:/Users/32886/.workbuddy/skills/evidence-based-visual-qa/SKILL.md
- Tags: 证据分级, 验收, 渲染验证
- See Also: LRN-20261129-001
