# ；。。。。。

**Phase B 代码审查（第一步：只读，未修改任何代码）**

- 审查对象：`fix/liquid-glass-local-repair` 工作区未提交改动（基线 `3ece378`）
- diff：main.js +107/−29、style.css +2/−2（`REPAIR_PHASE_B_DIFF.patch` 逐字核对）
- 重点：`setupHeaderRefraction()`（main.js L183–393）
- 方法：代码路径分析 + **运行时探测实证**（竞态探测脚本 `phase-b-race-probe.js`、C/D 组资源断言）
- 结论先行：**发现 1 个已确认问题（运行时复现）**，修复最小范围约 6 行；其余 16 个子项核过无碍

---

## 0. 审查基础核实

| 项            | 结果                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------- |
| 分支 / HEAD    | `fix/liquid-glass-local-repair` = `3ece378` ✓                                               |
| 工作区          | 仅 main.js / style.css 两个被跟踪文件修改（与报告一致），未 commit ✓                                           |
| Phase B 测试数据 | `phase-b-results.json`：17 PASS / 0 FAIL；N1 active、F2 map-decode-error、F3 resize后 degraded ✓ |
| 报告与代码一致性     | 报告描述的状态机与磁盘代码逐段吻合 ✓                                                                         |

---

## A. 异步竞态（6 子项）

### A1. Image 解码期间发生 resize —— ⚠️ 存在竞态窗口（并入 P1，变体 B）

时序：`apply()` → `verifyMapResource(url₁, onOk)` 进行中 → resize → rAF → `apply()` → `rebuild()` 更新 `feImg` href 为 url₂ → 类未挂 → 再次 `verifyMapResource(url₂, onOk)` → **两个 probe 并发**。

- 两个 probe 均成功 → onOk 挂类（幂等）→ 无害 ✓
- **过期 probe（url₁）失败/超时 → `degrade()` → 整体终态降级**，即使 url₂ 本可成功 → 误降级（见 P1）
- 说明：同一环境同一生成路径下 data URL 有效性一致，"url₁ 失败 url₂ 成功"实际难构造；但**代码层面无保护**，属逻辑缺陷

### A2. 解码期间进入移动端媒体查询 —— ❌ **已确认问题 P1（运行时复现）**

时序：probe 注册（active）→ 媒体查询 change → `apply()` → 摘类 + `suspended` → **延迟的 onerror/onerror 仍然执行 `degrade()`** → `suspended` 被污染为 `degraded` 终态 → **切回桌面被 `apply()` 首行阻断，永久失去折射（直到刷新）**。

**运行时复现证据**（`phase-b-race-probe.js`，Chromium，hook toDataURL 生成非法 PNG + Image.onerror 延迟 700ms）：

```
步骤0 probe注册后:   state=active,  hrefLen=502
步骤1 切移动端后:    state=suspended            ← 正确
步骤2 延迟onerror后:  state=degraded(reason=map-decode-error)   ← 过期 probe 污染
步骤3 切回桌面后:    state=degraded, backdrop=blur(16px), 无法恢复   ← 后果确认
```

真实世界触发概率低（data URL 解码为 ms 级，窗口 ≤1.5s，需窗口内恰好切换媒体查询），但缺陷确凿、后果明确（本次会话永久失去折射）。

### A3. 解码期间离开移动端媒体查询 —— ✓ 无问题

suspended → 回桌面 → `apply()` → rebuild（尺寸未变返回现有 href）→ 类未挂 → 重新 verify → 挂类。路径完整（Phase B N 组回归覆盖）。

### A4. 多次 apply() 并发执行 —— ✓ 基本安全

JS 单线程，apply 同步执行无真并发；RO 回调经 `cancelAnimationFrame + requestAnimationFrame` 去抖；媒体查询同步回调与 rAF 异步回调交错时，apply 幂等（rebuild 尺寸去重、类挂载幂等、degraded 首行短路）。唯一例外即 A1/A2 的 probe 交错（并入 P1）。

### A5. 旧 onload 回调覆盖新状态 —— ⚠️ 半保护

- **onOk 有保护**：`if (header.dataset.sdfState === 'active')` 才挂类 → suspended/degraded 下不会错误挂载 ✓
- **onerror/timeout 无保护**：不检查 state 上下文即 `degrade()` → P1 根因所在

### A6. 超时与 onload/onerror 重复执行 —— ✓ 已防

单 probe 内 `settled` 互斥：三回调首个触发后其余短路，`clearTimeout` 在 onload/onerror 中执行；timeout 触发后 settled=true，后续回调不再动作。跨 probe 的 degrade 叠加为幂等写（无害）。

## B. 降级终态（4 子项）

| 子项                       | 结论                                                                                               | 证据                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------ | --------------------------------------- |
| B1 degraded 后 RO 是否无意义工作 | **可接受**：RO 仍注册，但 resize → rAF → `apply()` 首行短路返回，无生成/解码/DOM 写；开销为一次函数调用                          | 代码路径 + F3 实测 resize 后 state 保持 degraded |
| B2 degraded 后媒体查询变化重新挂载  | **不会**：change → apply() 首行 `if (sdfState === 'degraded') return`                                 | 代码路径 ✓                                  |
| B3 sdfReason 保留原始失败原因    | **是**：degraded 后不再有新 degrade 调用，reason 稳定                                                        | F2 reason=map-decode-error 稳定 ✓         |
| B4 残留 URL / 错误滤镜引用       | **无害**：类摘除后 CSS backdrop-filter 为 blur() 声明，feImg href 残留值零引用；filter 节点保留 defs 无引用。清理反属多余 DOM 操作 | 代码路径 ✓                                  |

## C. 移动端资源开销（4 子项）—— 运行时断言（390px，hasTouch）

| 子项                         | 结论                                                            | 实测证据                                                  |
| -------------------------- | ------------------------------------------------------------- | ----------------------------------------------------- |
| C1 pointer:coarse 不初始化 SDF | **折射完全未启用**（不生成/不解码/不挂类）；filter 载体节点仍构建（惰性待命，零渲染成本）           | `imgDecodeCount=0`、`feImgHrefLen=0`、`state=suspended` |
| C2 ≤768px 不生成位移图           | **是**：rebuild 仅在 shouldApply 通过后调用                            | `feImgHrefLen=0` ✓                                    |
| C3 是否注册不必要 RO              | RO 仍注册——**判定为必要**：移动端旋转/分屏后回桌面需 RO 感知新尺寸重建；回调开销近零（rAF + 首行判断） | `roActive=true`（保留合理）                                 |
| C4 是否触发 Image 解码           | **否**：verify 仅存在于首次挂载路径                                       | `imgDecodeCount=0` ✓                                  |

遗留决策项（上轮报告 §8.1，本轮复核维持原判）：**filter 载体节点在移动端仍构建**。完全惰性构建可省一个 3 节点空 filter（内存几 KB、零渲染开销），代价是"回桌面"路径需补建+补结构自检、代码路径复杂化。**建议保持现状**，是否改由 ChatGPT 决策。

## D. 资源管理（4 子项）

| 子项                 | 结论                                                                                   | 证据                                                   |
| ------------------ | ------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| D1 重复创建 SVG filter | **不可能**：幂等守卫 + 门禁失败路径不设 sdfReady                                                     | 运行时：连调 3 次 `setupHeaderRefraction()`，filterCount 恒 1 |
| D2 重复注册监听器         | **不可能**：2 个 matchMedia change + 1 个 RO 全在幂等守卫之后                                      | 同上（N2 + D 组断言）                                       |
| D3 未清理的定时器         | **无泄漏**：verify timer 1500ms 在 onload/onerror 中 clearTimeout；timeout 自身触发后 settled 互斥 | 代码路径 ✓                                               |
| D4 页面重复初始化安全       | **安全**：刷新=新文档（defs 重新为空）；同页二次调用=幂等守卫                                                 | D 组运行时断言：二次+三次调用后 probe=1、filter=1                   |

---

## 审查结论汇总

### 已确认问题（1 项）

**P1（中危）：`verifyMapResource` 三个回调缺乏"上下文一致性校验"**——onerror/timeout 不检查当前状态与 URL 身份即执行 `degrade()`：

- 变体 A（已运行时复现）：suspended 窗口内过期 probe 失败 → suspended 被污染为 degraded 终态 → 切回桌面永久失去折射
- 变体 B（代码路径确认，本环境无法构造对比场景——同环境 data URL 有效性一致）：解码期间 resize 重建产生并发 probe，过期 probe 失败误降级新状态

### 潜在问题（1 项）

- P2（低危）：与 P1 同源，P1 修复即覆盖，无独立处理必要

### 不需要修改的部分（6 项，附理由）

1. degraded 后 RO 继续观察（apply 首行短路，开销近零）
2. 降级后 feImg href 残留（零引用，无害）
3. 单 probe 的 settled 互斥（已正确）
4. suspended 期间 href 保留（回桌面复用，URL 仍有效）
5. 移动端 filter 载体节点惰性待命（零渲染成本；惰性化收益极小、路径复杂化）——建议保持，留决策
6. onOk 的 state 检查（已正确）

### 建议修改的最小范围（待 ChatGPT 批准后执行）

**仅 `verifyMapResource()` 一处，约 6 行**：三个回调入口统一校验

```js
if (header.dataset.sdfState !== 'active' || feImg.getAttribute('href') !== url) {
  settled = true; clearTimeout(timer); return;   // 过期 probe：静默退出，不降级不挂类
}
```

- 效果：suspended 污染消除（回桌面重新验证，坏 URL 才降级）；并发误降级消除（过期 probe 静默）
- 不动：rebuild/apply/门禁/REFRACTION 参数/buildMap 算法/style.css/index.html/设计契约
- 修复后需补测试：竞态探测脚本改判"state 保持 suspended、切回桌面重新验证"为 PASS

### 附：审查产生的运行时证据

- `phase-b-race-probe.js`（竞态复现，输出见 A2）
- C/D 组资源断言（见 C/D 表格，内联于终端记录）
- 未修改任何站点代码；HEAD 仍为 `3ece378`；未 commit、未 push
