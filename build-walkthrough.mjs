import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const cases = JSON.parse(await fs.readFile(path.join(here, 'cases.json'), 'utf8'))
const response = JSON.parse(await fs.readFile(path.join(here, 'response.json'), 'utf8'))
const evidence = JSON.parse(await fs.readFile(path.join(here, 'evidence.json'), 'utf8'))
const events = (await fs.readFile(path.join(here, 'events.jsonl'), 'utf8'))
  .trim()
  .split(/\r?\n/)
  .map(line => JSON.parse(line))

const esc = value => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')

const byId = new Map(response.map(row => [row.id, row]))
const usages = events.filter(event => event.type === 'message.usage').map(event => event.usage)
const tokenSummary = usages.reduce((sum, usage) => ({
  input: sum.input + usage.inputTokens,
  output: sum.output + usage.outputTokens,
  generationMs: sum.generationMs + usage.generationMs,
}), { input: 0, output: 0, generationMs: 0 })
const speed = tokenSummary.output / (tokenSummary.generationMs / 1000)
const partialEvidence = new Set(['I', 'L'])

const inputCards = cases.map(({ id, source }) => `
  <div class="case">
    <span class="case-id">${esc(id)}</span>
    <span>${esc(source)}</span>
  </div>`).join('')

const responseRows = cases.map(({ id, source, decision: expected }) => {
  const row = byId.get(id)
  return `
    <tr class="${partialEvidence.has(id) ? 'attention' : ''}">
      <td><span class="mini-id">${esc(id)}</span></td>
      <td class="source">${esc(source)}</td>
      <td><span class="decision d-${esc(row.decision)}">${esc(row.decision)}</span></td>
      <td>${esc(row.evidence)}</td>
      <td>${esc(expected)}</td>
      <td class="ok">通过</td>
    </tr>`
}).join('')

const rawJson = '[\n' + response.map(row => '  ' + JSON.stringify(row)).join(',\n') + '\n]'

const toolRows = [
  ['01', 'read', '读取工作区 input.txt', 'completed'],
  ['02', 'write', '把 12 条分类写入 response.json', 'completed'],
  ['03', 'bash', 'python 解析 JSON，输出 valid json, items=12', 'completed · 许可 1 次'],
  ['04', 'artifact', '声明 response.json 为交付物', 'completed · size 1257'],
  ['05', 'compaction', '自动压缩长上下文后收尾', 'completed'],
  ['06', 'run.finished', '正常结束，无 error 字段', 'event 1332'],
].map(([order, name, detail, status]) => `
  <div class="timeline-row">
    <span class="order">${order}</span>
    <code>${esc(name)}</code>
    <span class="detail">${esc(detail)}</span>
    <span class="status">${esc(status)}</span>
  </div>`).join('')

const usageRows = usages.map((usage, index) => `
  <tr>
    <td>${index + 1}</td>
    <td>${usage.inputTokens}</td>
    <td>${usage.outputTokens}</td>
    <td>${usage.firstTokenMs} ms</td>
    <td>${(usage.generationMs / 1000).toFixed(2)} s</td>
  </tr>`).join('')

const reviewRows = cases.map(({ id, decision: expected }) => {
  const row = byId.get(id)
  const partial = partialEvidence.has(id)
  const note = id === 'I'
    ? '引文未包含“尚可认领 2 份”'
    : id === 'L'
      ? '引文未包含“已托管、无需垫资”'
      : '引文覆盖决定类别的关键条件'
  return `
    <tr class="${partial ? 'attention' : ''}">
      <td><span class="mini-id">${esc(id)}</span></td>
      <td><span class="decision d-${esc(row.decision)}">${esc(row.decision)}</span></td>
      <td>${esc(row.evidence)}</td>
      <td>${esc(expected)}</td>
      <td>${partial ? '<span class="warn">待补看</span>' : '<span class="ok">直接支持</span>'}</td>
      <td>${esc(note)}</td>
    </tr>`
}).join('')

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>悬赏分诊台 · 连续演示</title>
<style>
  :root {
    --bg: #080a0f;
    --panel: rgba(28, 31, 39, .83);
    --panel-soft: rgba(255, 255, 255, .055);
    --line: rgba(255, 255, 255, .105);
    --text: #f5f5f7;
    --muted: #a1a7b3;
    --blue: #79b8ff;
    --green: #72e6a6;
    --amber: #ffd57a;
    --red: #ff929a;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; min-height: 100%; background: var(--bg); color: var(--text); }
  body { font-family: "SF Pro Display", "Segoe UI Variable", "Microsoft YaHei UI", sans-serif; -webkit-font-smoothing: antialiased; }
  .slide {
    display: none;
    width: 1440px;
    height: 900px;
    overflow: hidden;
    position: relative;
    padding: 42px 54px 36px;
    background:
      radial-gradient(circle at 88% 12%, rgba(59, 130, 246, .19), transparent 31%),
      radial-gradient(circle at 6% 92%, rgba(16, 185, 129, .11), transparent 28%),
      linear-gradient(145deg, #090b10 0%, #0d1017 58%, #080a0f 100%);
  }
  .topline { display: flex; justify-content: space-between; align-items: center; color: var(--muted); font-size: 15px; letter-spacing: .04em; }
  .topline strong { color: #dfe7f5; font-weight: 600; }
  .headline { margin-top: 20px; display: flex; justify-content: space-between; align-items: end; gap: 24px; }
  h1 { margin: 0; font-size: 42px; line-height: 1.1; letter-spacing: -.035em; font-weight: 700; }
  .sub { margin: 8px 0 0; color: #b9c0cd; font-size: 17px; }
  .step { color: #b9c7dc; font-size: 15px; padding: 8px 13px; border-radius: 999px; background: rgba(255,255,255,.07); border: 1px solid var(--line); }
  .panel { background: var(--panel); border: 1px solid var(--line); border-radius: 22px; box-shadow: 0 24px 60px rgba(0,0,0,.27); }
  .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 24px; }
  .metric { padding: 18px 20px; border-radius: 18px; background: var(--panel-soft); border: 1px solid var(--line); }
  .metric .label { color: var(--muted); font-size: 13px; margin-bottom: 7px; }
  .metric .value { font-size: 28px; font-weight: 700; letter-spacing: -.025em; }
  .metric .unit { font-size: 13px; color: #c5ccd8; margin-left: 5px; letter-spacing: 0; font-weight: 500; }
  .rule-strip { margin-top: 20px; display: flex; gap: 10px; align-items: center; color: #cbd2de; font-size: 14px; }
  .chip { padding: 7px 11px; border-radius: 10px; background: rgba(121,184,255,.12); border: 1px solid rgba(121,184,255,.25); color: #b9dbff; }
  .arrow { color: #697386; }
  .content { margin-top: 20px; }
  .case-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 11px 14px; padding: 20px; }
  .case { display: grid; grid-template-columns: 34px 1fr; gap: 10px; align-items: start; min-height: 72px; padding: 12px 14px; border-radius: 14px; background: rgba(255,255,255,.045); font-size: 14px; line-height: 1.45; color: #d7dce5; }
  .case-id, .mini-id { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 9px; background: rgba(121,184,255,.12); color: #a9d3ff; font-weight: 700; font-family: ui-monospace, "SFMono-Regular", Consolas, monospace; }
  .two-col { display: grid; grid-template-columns: 1.04fr .96fr; gap: 16px; }
  .raw { padding: 17px 20px; height: 558px; overflow: hidden; font: 12.1px/1.55 ui-monospace, "SFMono-Regular", Consolas, monospace; color: #cfdcf0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .side-stack { display: grid; gap: 14px; align-content: start; }
  .info { padding: 18px 20px; }
  .info h3 { margin: 0 0 9px; font-size: 16px; }
  .info p { margin: 0; color: #b6becc; font-size: 14px; line-height: 1.62; }
  .hash { font: 12.5px/1.55 ui-monospace, Consolas, monospace; color: #9eb3cf; overflow-wrap: anywhere; }
  .decision { display: inline-block; padding: 5px 9px; border-radius: 9px; font-weight: 650; font-size: 13px; white-space: nowrap; }
  .d-排除 { background: rgba(255,146,154,.13); color: #ffc0c5; }
  .d-复核 { background: rgba(255,213,122,.13); color: #ffe1a5; }
  .d-竞赛 { background: rgba(186,156,255,.15); color: #d6c3ff; }
  .d-候选 { background: rgba(114,230,166,.13); color: #a9f3ca; }
  .timeline { padding: 14px 18px; }
  .timeline-row { display: grid; grid-template-columns: 38px 132px 1fr 190px; gap: 10px; align-items: center; min-height: 45px; border-bottom: 1px solid rgba(255,255,255,.065); font-size: 14px; }
  .timeline-row:last-child { border-bottom: 0; }
  .order { color: #718099; font: 12px ui-monospace, Consolas, monospace; }
  code { color: #9fd0ff; font: 13px ui-monospace, "SFMono-Regular", Consolas, monospace; }
  .detail { color: #c9ced8; }
  .status { color: #8f9bb0; text-align: right; font-size: 12.5px; }
  .table-wrap { padding: 12px 16px 14px; height: 541px; overflow: hidden; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th { text-align: left; color: #8d98ab; font-size: 12px; font-weight: 650; letter-spacing: .04em; padding: 8px 7px; border-bottom: 1px solid rgba(255,255,255,.11); }
  td { vertical-align: top; color: #d5d9e2; font-size: 12.2px; line-height: 1.34; padding: 8px 7px; border-bottom: 1px solid rgba(255,255,255,.06); }
  tr:last-child td { border-bottom: 0; }
  tr.attention td { background: rgba(255,213,122,.055); }
  .source { color: #b8c0cd; }
  .ok { color: var(--green); font-weight: 650; }
  .warn { color: var(--amber); font-weight: 700; }
  .section-label { color: #8591a5; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; margin: 0 0 8px; }
  .bottom-note { position: absolute; left: 54px; right: 54px; bottom: 23px; display: flex; justify-content: space-between; color: #748094; font-size: 12px; }
  .progress { display: flex; gap: 7px; align-items: center; }
  .dot { width: 9px; height: 9px; border-radius: 50%; background: #273041; }
  .dot.on { background: #86bfff; box-shadow: 0 0 16px rgba(134,191,255,.65); }
  .review-layout { display: grid; grid-template-columns: 1.46fr .54fr; gap: 16px; margin-top: 22px; }
  .review-table { padding: 12px 16px; height: 583px; overflow: hidden; }
  .review-table th { padding-top: 6px; padding-bottom: 7px; font-size: 11.6px; }
  .review-table td { font-size: 12px; line-height: 1.25; padding: 5.5px 6px; }
  .compact-table th { padding-top: 6px; padding-bottom: 7px; font-size: 11.6px; }
  .compact-table td { font-size: 11.5px; line-height: 1.27; padding: 5.5px 6px; }
  .review-side { display: grid; gap: 14px; align-content: start; }
  .callout { padding: 18px 19px; }
  .callout .big { font-size: 30px; font-weight: 750; letter-spacing: -.03em; margin: 2px 0 8px; }
  .callout p { color: #b7bfcc; font-size: 14px; line-height: 1.6; margin: 0; }
  .recovery { padding: 18px 19px; }
  .recovery h3 { margin: 0 0 12px; font-size: 16px; }
  .recovery-row { display: grid; grid-template-columns: 76px 1fr; gap: 10px; padding: 9px 0; border-top: 1px solid rgba(255,255,255,.07); font-size: 13px; color: #bfc6d2; }
  .recovery-row b { color: #f0f2f6; }
  .url { color: #75b6ff; }
</style>
</head>
<body>
<section class="slide" id="slide1">
  <div class="topline"><span><strong>HER Hack-Astron #10</strong> · Open track</span><span>SPARKACEHARNESS / LOCAL SPARK-X2.6-1.7B</span></div>
  <div class="headline"><div><h1>悬赏分诊台</h1><p class="sub">把 12 条合成悬赏交给本机模型，再用确定规则检查是否值得投入时间。</p></div><span class="step">01 / 05 · 实际输入</span></div>
  <div class="metrics">
    <div class="metric"><div class="label">合成样例</div><div class="value">12<span class="unit">条</span></div></div>
    <div class="metric"><div class="label">分类类别</div><div class="value">4<span class="unit">类</span></div></div>
    <div class="metric"><div class="label">参与者垫付</div><div class="value">不<span class="unit">允许</span></div></div>
    <div class="metric"><div class="label">私有数据</div><div class="value">0<span class="unit">条</span></div></div>
  </div>
  <div class="rule-strip"><span class="chip">排除</span><span class="arrow">→</span><span class="chip">复核</span><span class="arrow">→</span><span class="chip">竞赛</span><span class="arrow">→</span><span class="chip">候选</span><span>按优先级一次判断；每条只取原文中的逐字证据。</span></div>
  <div class="content panel case-grid">${inputCards}</div>
  <div class="bottom-note"><span>输入：cases.json · 12 条合成样例，无账户、联系人、凭证</span><span class="progress"><i class="dot on"></i><i class="dot"></i><i class="dot"></i><i class="dot"></i><i class="dot"></i></span></div>
</section>

<section class="slide" id="slide2">
  <div class="topline"><span><strong>HER Hack-Astron #10</strong> · Open track</span><span>LOCAL INFERENCE / CPU / Q4_K_M</span></div>
  <div class="headline"><div><h1>模型写出的原始交付物</h1><p class="sub">Spark-X2.6-1.7B 通过 Harness 的 write 工具写出 response.json；下图为全部内容，仅压缩空白排版。</p></div><span class="step">02 / 05 · 本机推理</span></div>
  <div class="content two-col">
    <pre class="panel raw">${esc(rawJson)}</pre>
    <div class="side-stack">
      <div class="panel info"><h3>固定模型与量化</h3><p>XHToken/Spark-X2.6-1.7B-GGUF<br>revision d975b0a5… · Q4_K_M · 1.65 GiB</p></div>
      <div class="panel info"><h3>交付文件</h3><p>response.json · 1,257 bytes<br>顶层 JSON 数组 · 12 个对象<br>字段仅含 id / decision / evidence</p></div>
      <div class="panel info"><h3>证据原文可定位</h3><p>检查器验证每条 evidence 都是该条 source 的连续子串，且编号不缺失、不重复。</p></div>
      <div class="panel info"><h3>文件 SHA-256</h3><span class="hash">${esc(evidence.checks.responseSha256)}</span></div>
    </div>
  </div>
  <div class="bottom-note"><span>模型：Spark-X2.6-1.7B Q4_K_M · device=none · context 16384 · output 6144</span><span class="progress"><i class="dot"></i><i class="dot on"></i><i class="dot"></i><i class="dot"></i><i class="dot"></i></span></div>
</section>

<section class="slide" id="slide3">
  <div class="topline"><span><strong>HER Hack-Astron #10</strong> · Open track</span><span>HARNESS / NATIVE TOOLS / EVENT STREAM</span></div>
  <div class="headline"><div><h1>Harness 实际执行链</h1><p class="sub">模型决定动作，Harness 管理工具、许可、上下文和交付声明，并把过程写入磁盘。</p></div><span class="step">03 / 05 · 执行证据</span></div>
  <div class="metrics">
    <div class="metric"><div class="label">墙钟耗时</div><div class="value">863.2<span class="unit">秒</span></div></div>
    <div class="metric"><div class="label">可见输出 token</div><div class="value">3,861</div></div>
    <div class="metric"><div class="label">可见生成速度</div><div class="value">${speed.toFixed(1)}<span class="unit">token/s</span></div></div>
    <div class="metric"><div class="label">事件流</div><div class="value">1,332<span class="unit">events</span></div></div>
  </div>
  <div class="content panel timeline">${toolRows}</div>
  <div class="content panel table-wrap" style="height:154px;margin-top:14px">
    <table>
      <thead><tr><th style="width:80px">响应</th><th>输入 token</th><th>输出 token</th><th>首 token</th><th>生成耗时</th></tr></thead>
      <tbody>${usageRows}</tbody>
    </table>
  </div>
  <div class="bottom-note"><span>许可仅一次：bash 只解析刚生成的 response.json；输入中被视作不可信数据</span><span class="progress"><i class="dot"></i><i class="dot"></i><i class="dot on"></i><i class="dot"></i><i class="dot"></i></span></div>
</section>

<section class="slide" id="slide4">
  <div class="topline"><span><strong>HER Hack-Astron #10</strong> · Open track</span><span>DETERMINISTIC CHECK / REVIEW.CSV</span></div>
  <div class="headline"><div><h1>确定性检查器 &amp; 复核表</h1><p class="sub">检查器不调用模型：它逐条核对编号、类别、引文子串和事前保留的参考标签。</p></div><span class="step">04 / 05 · 自动核对</span></div>
  <div class="metrics">
    <div class="metric"><div class="label">覆盖编号</div><div class="value">12 / 12</div></div>
    <div class="metric"><div class="label">标签一致</div><div class="value" style="color:var(--green)">12 / 12</div></div>
    <div class="metric"><div class="label">缺失或重复</div><div class="value">0</div></div>
    <div class="metric"><div class="label">自动需复查</div><div class="value">0</div></div>
  </div>
  <div class="content panel table-wrap">
    <table class="compact-table">
      <colgroup><col style="width:4%"><col style="width:34%"><col style="width:7%"><col style="width:31%"><col style="width:8%"><col style="width:8%"></colgroup>
      <thead><tr><th>编号</th><th>原文</th><th>模型判断</th><th>引用</th><th>参考</th><th>定位</th></tr></thead>
      <tbody>${responseRows}</tbody>
    </table>
  </div>
  <div class="bottom-note"><span>输出：review.csv · UTF-8 · 引用单元格按 CSV 规则转义并中和公式前缀</span><span class="progress"><i class="dot"></i><i class="dot"></i><i class="dot"></i><i class="dot on"></i><i class="dot"></i></span></div>
</section>

<section class="slide" id="slide5">
  <div class="topline"><span><strong>HER Hack-Astron #10</strong> · Open track</span><span>HUMAN REVIEW / LIMITATIONS</span></div>
  <div class="headline"><div><h1>自动通过，仍需接收人复核</h1><p class="sub">检查器能证明“标签一致且引文存在”，不能证明“引文足以支持决定”。</p></div><span class="step">05 / 05 · 人工关注项</span></div>
  <div class="review-layout">
    <div class="panel review-table">
      <table>
        <colgroup><col style="width:47px"><col style="width:66px"><col style="width:205px"><col style="width:66px"><col style="width:82px"><col style="width:175px"></colgroup>
        <thead><tr><th>编号</th><th>模型判断</th><th>引用证据</th><th>参考</th><th>证据范围</th><th>接收人要看什么</th></tr></thead>
        <tbody>${reviewRows}</tbody>
      </table>
    </div>
    <div class="review-side">
      <div class="panel callout"><div class="section-label">自动结果之外</div><div class="big">10 直接支持<br><span style="color:var(--amber)">2 条待补看</span></div><p>I、L 的类别与完整原文相符，但模型只引用了“允许 AI / 有名额”的部分，未在引文里覆盖名额数量、资金托管或零垫付条件。</p></div>
      <div class="panel recovery"><h3>可恢复失败：4096 → 6144</h3><div class="recovery-row"><b>首次</b><span>输出在 G 条写文件参数处截断，没有生成 response.json。</span></div><div class="recovery-row"><b>调整</b><span>输出上限提高到 6144，并要求最短证据、禁止长篇推演。</span></div><div class="recovery-row"><b>再次</b><span>相同 12 条输入与相同本地模型成功交付；未修改模型输出。</span></div></div>
      <div class="panel callout"><div class="section-label">边界</div><p>12/12 只针对本次自编样例。公开投稿未把自动检查冒充人工签字；真实投入前仍由接收人确认资金、名额、截止时间与付款条件。</p></div>
    </div>
  </div>
  <div class="bottom-note"><span>人类参与者：tianlang-11 · AI 协助：OpenAI Codex（代码、执行、核查、报告）</span><span class="progress"><i class="dot"></i><i class="dot"></i><i class="dot"></i><i class="dot"></i><i class="dot on"></i></span></div>
</section>
<script>
  const selected = Number(new URLSearchParams(location.search).get('slide') || 1);
  document.querySelectorAll('.slide').forEach((node, index) => {
    node.style.display = index + 1 === selected ? 'block' : 'none';
  });
  document.title = '悬赏分诊台 · 演示 ' + selected;
</script>
</body>
</html>
`

await fs.writeFile(path.join(here, 'walkthrough.html'), html, 'utf8')
console.log(`walkthrough.html generated from ${cases.length} cases and ${events.length} events`)
