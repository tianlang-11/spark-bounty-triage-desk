# 悬赏分诊台 · Bounty Triage Desk

[HER Hack-Astron #10](https://github.com/XHToken/spark-ace-harness/issues/7) 的 Open track 参赛项目。项目把一批公开的模拟悬赏信息交给本机 **SparkACEHarness + Spark-X2.6-1.7B Q4_K_M**，让模型输出可定位的分类结果，再交给确定性检查器生成可复核表格。使用者是独立开发者或小工作室，用来决定哪些任务可以先核实后投入时间。

**投稿状态：已发布并完成登记。** 2026-12-27，正式作品发布在 [Hugging Face Discussion #54](https://huggingface.co/XHToken/Spark-X2.6-1.7B-GGUF/discussions/54)，并在 [比赛原帖](https://github.com/XHToken/spark-ace-harness/issues/7#issuecomment-8109161095) 回复了项目直链。比赛设置为评委择优评出一名获奖者，奖金为 USD 100，由主办方在结果公布后私下联系获奖者；投稿不等于获奖，本项目尚未产生比赛收入。

## 任务与成功条件

固定输入为 12 条自编、无个人数据的模拟悬赏信息，覆盖：

- 满额任务仍显示“开放”、项目终止后撤回、仅给不能兑换现金的积分、要求参与者垫付；
- 出资人未承诺、付款计时规则未确认、设备或资格条件不明确、单胜者竞赛；
- 出资与名额明确、允许 AI 协助、参与者无需垫付的候选。

分类规则在运行前固定为：

1. 按“排除 → 复核 → 竞赛 → 候选”的优先级，每条只选一个类别。
2. `排除`：已满额、已撤回、只给积分或署名、禁止 AI 核心贡献、必须先垫付。
3. `复核`：出资、资格、设备或付款规则不明确。
4. `竞赛`：评委择优发奖。
5. `候选`：资金、名额、允许 AI 和零垫付条件明确。
6. 每条给出输入原文中的逐字子串作证据。

成功条件也在运行前固定：生成有效 JSON 数组，恰好覆盖 A–L 十二个编号；每条类别属于四类之一；证据必须是原文字符串；随后与提前保留的 12 条参考标签逐条比较。标签分布为 5 个排除、4 个复核、1 个竞赛、2 个候选。

## 实际运行与结果

运行日期为 2026-12-27。模型在 Harness 内完成了以下动作：

1. 使用 `read` 读取工作区 `input.txt`。
2. 使用 `write` 写入 `response.json`。
3. 主动调用 `bash` 解析刚写入的 JSON；Harness 发出一次工具许可请求，无人值守运行器只批准了这条工作区内的只读解析命令。
4. 使用 `artifact` 把 `response.json` 声明为交付物。
5. Harness 自动压缩长上下文并记录最终 `run.finished`。

检查器输出：

```text
共 12 条，自动核对通过 12 条，需复查 0 条。
```

这里的 **12/12** 指模型输出与本次自编样例的预设参考标签一致，并且引文可在原文中逐字定位。它只说明这 12 条固定样例的结果，不是公开基准分数，也不能预测比赛获奖概率。

完整运行的事件数为 1,332，输出文件为 `response.json`（1,257 字节），复核表为 `review.csv`。一次成功运行的墙钟耗时为 863.175 秒（约 14 分 23 秒）。事件流记录了 5 次可见助手响应，合计输入 27,024 token、输出 3,861 token，可见响应生成时间合计 297.053 秒，约 13.0 token/s；墙钟耗时还包含模型加载、工具调用、上下文压缩和 Harness 调度。自动压缩产生的隐藏调用没有混入这 3,861 个可见输出 token。

### 证据质量的人工检查项

自动检查器只判断类别是否匹配、引文是否为原文子串，不能证明引文足以支持结论。逐条阅读后：

- B、C、E、F、G、H、J、K 的引文直接指向关键排除、复核或竞赛条件；A、D 指向待确认的计时或设备资格条件。
- **I 和 L 的引文覆盖不完整。** I 的“明确允许 AI 协助，无需付费”没有单独包含“尚可认领 2 份”；L 的“允许 AI 辅助，尚有名额”没有单独包含“款项已托管、提交前不用垫资”。两条的完整原文和预设类别均支持“候选”，但仅凭引文无法复核全部候选条件。

因此表格不会把自动通过等同于人工批准。`review.csv` 保留了检查器的原始“核对原文”列；接收人仍应核对 I、L 以及所有会触发投入时间的决定。本次公开样例是合成数据，没有执行和付款风险；真实悬赏仍需人到发布方原帖确认资金、名额、截止时间与付款规则。

## Harness、模型与硬件

| 项目 | 固定值 |
| --- | --- |
| SparkACEHarness | Git commit `241b2d51e9c5c8c6a12287e90ab6e1eddf0f18a6`；Node.js v24.11.1；pnpm 11.5.2 |
| Harness 功能 | 本地模型运行时、原生 `read/write/bash/artifact` 工具、工具许可事件、上下文压缩、事件流与最终运行事件 |
| 模型 | `XHToken/Spark-X2.6-1.7B-GGUF`，catalog revision `d975b0a516dc8246432468178e28bc32d1ba52dc`，`Q4_K_M` |
| 权重 | `Spark-X2.6-1.7B-Q4_K_M.gguf`，1,768,720,512 字节，SHA-256 `7abd9859c10924be3c583945456fa9b25d0569484876105a7b7376f7938fffb7` |
| 本地运行时 | SparkACEHarness `runtime-v1` 的 `sparkaceharness-runtime-win32-x64.zip`，解包到 `resources/local-model/runtime/win32-x64` |
| 主机 | Windows x64 内核 10.0.26300；AMD Ryzen AI 9 HX 370；24 个逻辑 CPU；11.62 GiB 可用内存 |
| 推理设备 | CPU，`device=none`，`gpuLayers=0`；机器有 AMD Radeon 890M，但本基线禁用了 GPU 与 DSpark 生成加速 |
| 推理参数 | `contextWindow=16384`，`outputTokenLimit=6144`，`threads=auto`，`kvCache=f16`，`temperature` 未额外覆写 |
| 工作区 | 每次运行使用单独的 `runs/<UTC 时间>/workspace`，只放本次输入与交付文件 |

该任务是端到端路径：分类 token 由本机 Spark-X2.6 产生；没有把分类发给云端模型或其它端点。OpenAI Codex 助手参与了脚本编写、运行操作、结果核查和报告起草，这不属于模型推理端点。

## 可恢复失败与限制

第一次真实尝试把 `outputTokenLimit` 设为 4096。模型开始生成 `write(response.json)`，但参数写到 G 条证据时被上限截断，工作区没有生成可检查的 `response.json`。原始会话状态保存在 [`aborted-4096-conversation.json`](aborted-4096-conversation.json) 和 [`aborted-4096-session.jsonl`](aborted-4096-session.jsonl)。

第二次保持同一套 12 条输入与同一模型，做了两项改变：把输出上限提高到 6144，并把提示收紧为“只保留最短逐字证据、不要长篇推演”。本次运行生成了有效 `response.json`。因此这项恢复展示的是**可容纳长推理的输出预算和输入约束**，不是模型准确率提升；样本只有一轮 A/B 对照，不能据此估计一般成功率。

其它限制：

- 1.7B 模型在 CPU 上生成 3,161 token 的思考与工具参数花了约 251 秒；收尾又触发自动压缩调用，整个流程明显慢于交互式用途。
- 模型虽写对 12/12 类别，但推理中反复自我检查，并遗漏 I、L 引文里的部分候选条件；标签正确不等于论证充分。
- Harness 依赖使用的内核必须应用仓库固定补丁。本机 pnpm 链接阶段曾停住，最终按锁文件包版本手动建立工作区链接并应用该补丁；`pnpm install --frozen-lockfile` 是常规复现方法，但应在日志中确认补丁生效。
- `node check.mjs test` 的 7 项通过仅验证校验器接受的输入/拒绝的坏输入，不是模型成绩。

## 连续演示

下面五张图由实际保存的输入、模型输出、事件流和检查结果渲染，截图与原始文件一一对应：

1. 输入与预先固定的规则。
2. 本机模型写出的完整 `response.json`。
3. Harness 的工具执行、许可事件和最终事件摘要。
4. 确定性检查器生成的 `review.csv`。
5. 证据范围诊断：自动通过 12 条，仍需接收人关注的 2 条。

![01 输入](01-input.jpg)

![02 本机模型输出](02-response.jpg)

![03 Harness 执行记录](03-harness-events.jpg)

![04 自动核对表](04-review.jpg)

![05 人工关注项](05-human-review.jpg)

## 复现

公共仓库只包含脚本、12 条合成输入、运行产物和报告，不重新分发 GGUF 权重。

```powershell
git clone https://github.com/XHToken/spark-ace-harness.git
git -C spark-ace-harness checkout 241b2d51e9c5c8c6a12287e90ab6e1eddf0f18a6

# 使用 Node.js 24.11.1 和 pnpm 11.5.2
cd spark-ace-harness
pnpm install --frozen-lockfile
node scripts/fetch-uv.mjs
node scripts/fetch-local-model.mjs
cd ..

curl.exe -L --fail --output Spark-X2.6-1.7B-Q4_K_M.gguf `
  https://huggingface.co/XHToken/Spark-X2.6-1.7B-GGUF/resolve/d975b0a516dc8246432468178e28bc32d1ba52dc/Spark-X2.6-1.7B-Q4_K_M.gguf

node check.mjs test
node run-spark.mjs
```

`run-spark.mjs` 在脚本所在目录查找 `spark-ace-harness`、GGUF、`cases.json` 和 `check.mjs`。默认采用本报告表中固定的 CPU 设置，为每次运行新建 `runs/<UTC 时间>/`，并保存 `events.jsonl`、`evidence.json`、`response.json` 和 `review.csv`。启动一次真实运行会在本机启动 `llama-server` 并占用数 GB 内存；模型下载、推理耗时和首次 Python 技能环境准备均需另计。

## 文件

| 文件 | 用途 |
| --- | --- |
| [`run-spark.mjs`](run-spark.mjs) | Node.js 驱动的固定实验，不参与分类 |
| [`cases.json`](cases.json) | 12 条合成输入及事前参考标签 |
| [`input.txt`](input.txt) | 实际提供给模型的文本 |
| [`check.mjs`](check.mjs) | 格式、引文和参考标签检查器 |
| [`review.csv`](review.csv) | 真实运行检查器生成的复核表 |
| [`response.json`](response.json) | 本地模型经 Harness 写出的原始交付物 |
| [`setup.json`](setup.json)、[`evidence.json`](evidence.json) | 固定配置、耗时、校验和与命令输出 |
| [`events.jsonl`](events.jsonl) | 1,332 条 Harness 事件 |
| [`walkthrough.html`](walkthrough.html) | 五屏演示的源页面 |
| [`aborted-4096-conversation.json`](aborted-4096-conversation.json)、[`aborted-4096-session.jsonl`](aborted-4096-session.jsonl) | 4096 token 截断现场与原始会话记录 |

## 贡献与披露

- **Human participant：** GitHub 用户 [`tianlang-11`](https://github.com/tianlang-11)。提出目标、授权账户公开提交，并对是否实际投入时间做最终决定；本次公开投稿未把自动检查冒充人工签字。
- **AI assistance：** OpenAI Codex 编写驱动与检查代码、下载固定依赖、执行本地模型、核对输出、生成演示图并起草本报告。模型分类步骤由上报的本地 Spark-X2.6 权重执行。
- **数据：** 全部 12 条悬赏均为合成模拟文本；没有读取用户账本、联系人、支付凭证或私有邮件。模型被明确告知输入是不可信数据。

这是一份本地工作流实证和可复核交付，不是收入证明，也不保证比赛奖金。
