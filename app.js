/* Pittsburgh Permit Intake: demo workspace. Plain JavaScript, no build step. */
;(function () {
  const TH = 0.85 // the gate's "sure" threshold
  const NS = 'http://www.w3.org/2000/svg'
  const $ = (s, r = document) => r.querySelector(s)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const byId = Object.fromEntries(CASES.map((c) => [c.id, c]))

  /* ---------------- icons ---------------- */
  const ICON = {
    folder: '<path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
    book: '<path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Z"/><path d="M12 5v15"/>',
    agents: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M12 7.5v4M12 11.5 6.5 16M12 11.5l5.5 4.5"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="m6 6 12 12M6 18 18 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    file: '<path d="M14 2H5v20h14V7l-5-5Z"/><path d="M14 2v6h5M8 13h8m-8 4h6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4m0 3v.5"/>',
    shield: '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z"/><path d="m8 12 3 3 5-6"/>',
    mail: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    play: '<path d="M7 4v16l13-8L7 4Z"/>',
    screen: '<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
    alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4m0 3v.5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    ext: '<path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7"/>',
  }
  const icon = (n, s = 18, cls = '') => `<svg class="ic ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`

  /* ---------------- state ---------------- */
  const KEY = 'pgh-intake-demo-v2'
  let done = {} // { caseId: { taskKey: timeString } }
  try { done = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (e) { done = {} }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)) } catch (e) {} }
  const isDone = (c, k) => !!(done[c.id] && done[c.id][k])
  let clock = 0
  const stamp = () => { const base = new Date(2026, 10, 30, 13, 30 + clock++); return base.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) }
  function doTask(c, k) {
    done[c.id] = done[c.id] || {}
    done[c.id][k] = stamp()
    save()
    route()
    toast(c.tasks.find((t) => t.key === k).done)
  }
  function resetDemo() { done = {}; save(); route(); toast('Demo reset') }

  /* ---------------- derived case facts ---------------- */
  function gate(c) {
    const T = TIERS[c.tier]
    const low = c.items.filter((i) => i.conf < TH)
    const rules = [
      { label: `Every checklist item read with confidence ${TH.toFixed(2)} or higher`, pass: !low.length, note: low.length ? `${low.map((i) => i.cite).join(', ')} below ${TH.toFixed(2)}` : 'All items' },
      { label: 'No structure, fire or zoning item in the file', pass: !c.flags.length, note: c.flags.length ? c.flags.map((f) => f.kind).join(', ') : 'None found' },
      { label: `${T.name} lets the agent email the applicant`, pass: T.grid.email[0] === 'agent', note: T.grid.email[1] },
    ]
    return { rules, yes: rules.every((r) => r.pass), fails: rules.filter((r) => !r.pass).length }
  }
  function nextTask(c) { return c.tasks.find((t) => !isDone(c, t.key)) }
  function status(c) {
    const g = gate(c)
    const n = nextTask(c)
    if (!n) return g.yes ? { text: 'Issued', cls: 'ok', owner: 'Done' } : { text: 'Waiting on applicant', cls: 'muted', owner: c.tier === 'com' ? 'Applicant and examiner' : 'Applicant' }
    if (g.yes) return { text: 'Emailed by agent, ready to issue', cls: 'ok', owner: 'Staff' }
    if (c.tier === 'com') return { text: 'Examiner required', cls: 'warn', owner: 'Staff' }
    return { text: 'Needs staff review', cls: 'warn', owner: 'Staff' }
  }
  const counts = (c) => ({
    found: c.items.filter((i) => i.status === 'Found').length,
    missing: c.items.filter((i) => i.status === 'Missing').length,
    unread: c.items.filter((i) => i.status === 'Unreadable').length,
  })
  const pages = (c) => c.docs.reduce((a, d) => a + d.pages, 0)

  /* ---------------- the agent run as a message sequence ---------------- */
  function runSteps(c) {
    const g = gate(c)
    const k = counts(c)
    const low = c.docs.filter((d) => d.conf < TH)
    const S = []
    const step = (title, narr, msgs) => S.push({ title, narr, msgs })
    step('Received', `${c.id} arrives from OneStopPGH with ${c.docs.length} files. The orchestrator opens a run and starts the log.`, [
      { from: 'portal', to: 'orch', label: `new_application("${c.id}")`, note: `${c.docs.length} files, ${pages(c)} pages` },
    ])
    step('Read', `The orchestrator hands the files to the Reader agent (Claude Sonnet 5.5). Scanned pages go through OCR first.`, [
      { from: 'orch', to: 'reader', label: `read(${c.docs.length} files)` },
      ...c.docs.filter((d) => d.ocr).map((d) => ({ from: 'reader', to: 'reader', label: `ocr_pdf("${d.file}")`, note: `confidence ${d.conf.toFixed(2)}`, bad: d.conf < TH })),
      { from: 'reader', to: 'orch', ret: true, label: `${pages(c)} pages read${low.length ? `, ${low.length} below ${TH.toFixed(2)}` : ''}`, bad: !!low.length },
    ])
    step('Sort', `The Sorter agent (Claude Haiku 5.5, smaller and cheaper) sorts the permit type and tier, and looks up zoning.`, [
      { from: 'orch', to: 'sorter', label: 'classify()' },
      { from: 'sorter', to: 'sorter', label: `zoning_lookup("${c.address}")`, note: c.sort.zoning },
      { from: 'sorter', to: 'orch', ret: true, label: `${TIERS[c.tier].name}: ${c.sort.type.split(', ')[1]}` },
    ])
    step('Check', `The Checker agent (Claude Sonnet 5.5) checks each item against the ${TIERS[c.tier].name} checklist and cites the rule it used.`, [
      { from: 'orch', to: 'checker', label: 'check(items)' },
      { from: 'checker', to: 'checker', label: `get_checklist("${c.checklist}")`, note: `${c.items.length} items` },
      { from: 'checker', to: 'checker', label: `search_code(${c.items.map((i) => i.cite).join(', ')})` },
      { from: 'checker', to: 'orch', ret: true, label: `${k.found} found, ${k.missing} missing${k.unread ? `, ${k.unread} unreadable` : ''}${c.flags.length ? `; flags: ${c.flags.map((f) => f.kind).join(', ')}` : ''}`, bad: k.missing + k.unread + c.flags.length > 0 },
    ])
    step('Gate', g.yes ? 'A fixed rule, not a model, decides. All three rules pass, so the agents may finish alone.' : `A fixed rule, not a model, decides. ${g.fails} of 3 rules fail, so the file goes to staff.`, [
      { from: 'orch', to: 'gate', label: 'evaluate(results)' },
      { from: 'gate', to: 'orch', ret: true, label: g.yes ? 'Yes: continue' : `No: ${g.fails} of 3 rules fail`, bad: !g.yes },
    ])
    if (g.yes) {
      step('Draft', 'The Drafter agent fills an approved template. It cannot write outside the template.', [
        { from: 'orch', to: 'drafter', label: `fill_template("${c.template}")` },
        { from: 'drafter', to: 'orch', ret: true, label: 'draft fits format' },
      ])
      step('Send', `${TIERS[c.tier].name} is routine, so the orchestrator sends the email. This is the only job done without a person.`, [
        { from: 'orch', to: 'portal', label: 'send_email(draft)', note: 'demo: nothing is sent' },
        { from: 'orch', to: 'staff', label: 'ready_to_issue()' },
      ])
      if (isDone(c, 'issue')) step('Issue', 'Approving or issuing is always a person.', [{ from: 'staff', to: 'staff', label: 'issue_permit()', note: done[c.id].issue, human: true }])
    } else {
      step('Route', 'The orchestrator calls route_to_staff() with the reasons attached. A person takes over.', [
        { from: 'orch', to: 'staff', label: 'route_to_staff(reasons)', note: g.rules.filter((r) => !r.pass).map((r) => r.note).join('; ') },
      ])
      const human = []
      if (isDone(c, 'review')) human.push({ from: 'staff', to: 'staff', label: 'review("Ledger_detail_scan.pdf")', note: 'unreadable: ask for a new copy', human: true })
      if (isDone(c, 'confirm')) human.push({ from: 'staff', to: 'staff', label: 'confirm_checklist()', note: done[c.id].confirm, human: true })
      if (isDone(c, 'examiner')) human.push({ from: 'staff', to: 'staff', label: 'assign_examiner("Fire", "Structure")', human: true })
      if (human.length) step('Staff review', 'A person reviews what the gate stopped. The agents wait.', human)
      if (isDone(c, 'draft')) step('Draft', 'Staff ask for a correction request. The Drafter agent fills an approved template, and the draft goes back to staff.', [
        { from: 'staff', to: 'orch', label: 'request_draft()', human: true },
        { from: 'orch', to: 'drafter', label: `fill_template("${c.template}")` },
        { from: 'drafter', to: 'orch', ret: true, label: 'draft fits format' },
        { from: 'orch', to: 'staff', label: 'draft for approval' },
      ])
      if (isDone(c, 'send')) step('Send', 'Staff approve first. Only then does the email go out.', [
        { from: 'staff', to: 'orch', label: 'approve(draft)', human: true },
        { from: 'orch', to: 'portal', label: 'send_email(draft)', note: 'demo: nothing is sent' },
      ])
    }
    const n = nextTask(c)
    if (n) S.push({ title: 'Waiting', narr: `Next, staff: ${n.label.toLowerCase()}.`, msgs: [{ from: 'staff', to: 'staff', label: n.label, pending: true }] })
    // simulated timing for the log
    let t = 0
    S.forEach((s) => s.msgs.forEach((m) => { t += m.human || m.pending ? 0 : m.ret ? 2.4 : 0.5; m.t = t }))
    return S
  }

  /* ---------------- sequence diagram (SVG) ---------------- */
  const LANES = ['portal', 'orch', 'reader', 'sorter', 'checker', 'gate', 'drafter', 'staff']
  function seqSVG(steps, upto) {
    const LX = (i) => 172 + i * 120
    const x = Object.fromEntries(LANES.map((l, i) => [l, LX(i)]))
    const W = LX(LANES.length - 1) + 70
    let y = 22
    const parts = []
    const rows = []
    steps.forEach((s, si) => {
      const y0 = y
      s.msgs.forEach((m) => { const h = m.from === m.to ? 46 : 40; rows.push({ m, y: y + (m.from === m.to ? 12 : 24), si }); y += h })
      parts.push({ si, y0, y1: y, title: s.title })
      y += 10
    })
    const H = y + 30
    // sticky header with the lanes
    let head = `<svg class="seq" viewBox="0 0 ${W} 70" width="${W}" height="70" aria-hidden="true"><rect class="sq-harness top" x="${x.orch - 60}" y="6" width="${x.drafter - x.orch + 120}" height="80" rx="12"/>`
    LANES.forEach((l) => {
      const A = AGENTS[l]
      head += `<line class="sq-life k-${A.kind}" x1="${x[l]}" x2="${x[l]}" y1="62" y2="70"/><g class="sq-head k-${A.kind}"><rect x="${x[l] - 56}" y="12" width="112" height="50" rx="8"/><text x="${x[l]}" y="33" text-anchor="middle" class="sq-hn">${esc(A.name)}</text><text x="${x[l]}" y="51" text-anchor="middle" class="sq-hs">${esc(A.short || A.sub)}</text></g>`
    })
    head += '</svg>'
    let svg = `<svg class="seq" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Sequence of messages between the orchestrator, the agents, the policy gate and staff for this application">`
    svg += `<defs>${['n', 'p', 'r', 'b'].map((k) => `<marker id="sq-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="mk-${k}"/></marker>`).join('')}</defs>`
    svg += `<rect class="sq-harness" x="${x.orch - 60}" y="-20" width="${x.drafter - x.orch + 120}" height="${H + 8}" rx="12"/>`
    svg += `<text class="sq-harness-l" x="${x.orch - 48}" y="${H - 16}">HARNESS · only these tools · every call logged</text>`
    parts.forEach((p) => {
      svg += `<g class="sq-step${p.si < upto ? '' : ' hidden'}" data-step="${p.si}"><line x1="8" x2="${W - 8}" y1="${p.y0 - 4}" y2="${p.y0 - 4}" class="sq-sep"/><text x="12" y="${p.y0 + 18}" class="sq-stepn">${p.si + 1}</text><text x="32" y="${p.y0 + 18}" class="sq-stept">${esc(p.title)}</text></g>`
    })
    LANES.forEach((l) => { svg += `<line class="sq-life k-${AGENTS[l].kind}" x1="${x[l]}" x2="${x[l]}" y1="0" y2="${H - 30}"/>` })
    rows.forEach(({ m, y: my, si }) => {
      const cls = m.pending ? 'pend' : m.human ? 'human' : m.ret ? 'ret' : 'call'
      const mk = m.pending || m.human ? 'p' : m.bad ? 'b' : m.ret ? 'r' : 'n'
      let g = `<g class="sq-msg ${cls}${m.bad ? ' bad' : ''}${si < upto ? '' : ' hidden'}" data-step="${si}">`
      if (m.from === m.to) {
        const X = x[m.from]
        g += `<path d="M${X} ${my} h30 v18 h-26" marker-end="url(#sq-${mk})"/>`
        g += `<text x="${X + 38}" y="${my + 8}" class="sq-l">${esc(m.label)}</text>`
        if (m.note) g += `<text x="${X + 38}" y="${my + 24}" class="sq-n">${esc(m.note)}</text>`
        if (m.pending) g += `<rect x="${X - 7}" y="${my - 2}" width="14" height="24" rx="3" class="sq-pend-box"/>`
      } else {
        const x1 = x[m.from], x2 = x[m.to]
        const dir = x2 > x1 ? 1 : -1
        g += `<path d="M${x1 + dir * 6} ${my} H${x2 - dir * 8}" marker-end="url(#sq-${mk})"/>`
        const mid = (x1 + x2) / 2
        g += `<text x="${mid}" y="${my - 8}" text-anchor="middle" class="sq-l">${esc(m.label)}</text>`
        if (m.note) g += `<text x="${mid}" y="${my + 15}" text-anchor="middle" class="sq-n">${esc(m.note)}</text>`
      }
      svg += g + '</g>'
    })
    svg += '</svg>'
    return `<div class="seq-inner" style="width:${W}px"><div class="seq-head">${head}</div>${svg}</div>`
  }

  /* ---------------- system diagram (How the agents work) ---------------- */
  function systemSVG() {
    const W = 1080, H = 430
    const box = (x, y, w, h, A, cls, extra = '') => `<g class="sys-node ${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/><text x="${x + w / 2}" y="${y + 26}" text-anchor="middle" class="sys-n">${esc(A.name)}</text><text x="${x + w / 2}" y="${y + 45}" text-anchor="middle" class="sys-s">${esc(A.sub)}</text>${extra}</g>`
    const tools = (x, y, w, list) => list.map((t, i) => `<text x="${x + w / 2}" y="${y + 70 + i * 17}" text-anchor="middle" class="sys-t">${t}</text>`).join('')
    let s = `<svg class="sys" viewBox="0 0 ${W} ${H}" role="img" aria-label="The orchestrator inside the harness hands work to four agents and a policy gate. The portal sends applications in. Staff receive anything the gate stops.">`
    s += `<defs><marker id="sy" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#1b344e"/></marker><marker id="syg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#b98a1c"/></marker></defs>`
    s += `<rect class="sq-harness" x="170" y="14" width="740" height="400" rx="14"/><text class="sys-hl" x="190" y="40">HARNESS</text><text class="sys-hr" x="890" y="40" text-anchor="end">only these tools · no approve tool · every answer fits a format · every call logged</text>`
    s += box(440, 64, 200, 62, AGENTS.orch, 'harness')
    const xs = [190, 336, 482, 628, 774]
    const keys = ['reader', 'sorter', 'checker', 'gate', 'drafter']
    keys.forEach((k, i) => {
      const A = AGENTS[k]
      s += `<path d="M540 126 V176 H${xs[i] + 63} V226" class="sys-e" marker-end="url(#sy)" marker-start="url(#sy)"/>`
      s += box(xs[i], 228, 126, 126, A, A.kind === 'agent' ? 'agent' : 'harness', A.tools ? tools(xs[i], 228, 126, A.tools) : `<text x="${xs[i] + 63}" y="298" text-anchor="middle" class="sys-t">3 rules</text>`)
    })
    s += box(16, 70, 130, 52, AGENTS.portal, 'system')
    s += `<path d="M146 96 H438" class="sys-e" marker-end="url(#sy)"/><text x="292" y="88" text-anchor="middle" class="sys-el">new application</text>`
    s += box(934, 64, 130, 62, AGENTS.staff, 'person')
    s += `<path d="M640 95 H932" class="sys-e g" marker-end="url(#syg)" marker-start="url(#syg)"/><text x="786" y="86" text-anchor="middle" class="sys-el g">route_to_staff() · approve</text>`
    s += `<g class="sys-node system"><rect x="934" y="250" width="130" height="52" rx="10"/><text x="999" y="276" text-anchor="middle" class="sys-n">Applicant</text><text x="999" y="294" text-anchor="middle" class="sys-s">by email</text></g>`
    s += `<path d="M999 128 V248" class="sys-e g" marker-end="url(#syg)"/><text x="1006" y="196" class="sys-el g">staff approve</text>`
    s += `<text x="540" y="392" text-anchor="middle" class="sys-el">EZ Permit only: after the gate says yes, the orchestrator may send the Drafter's email without staff.</text>`
    s += '</svg>'
    return s
  }

  /* ---------------- shared bits ---------------- */
  function tierTag(t) { return `<span class="tier t-${t}"><i></i>${TIERS[t].name}</span>` }
  function statusTag(st) { return `<span class="st st-${st.cls}"><i></i>${st.text}</span>` }
  function conf(x) { const low = x < TH; return `<span class="conf${low ? ' low' : ''}"><span class="bar"><span style="width:${Math.round(x * 100)}%"></span></span>${x.toFixed(2)}</span>` }
  function crumbs(list) {
    $('#crumbs').innerHTML = list.map((l, i) => (i < list.length - 1 ? `<a href="${l[1]}">${esc(l[0])}</a>${icon('chevron', 14, 'sep')}` : `<span>${esc(l[0])}</span>`)).join('')
  }
  function tierGrid(only) {
    const tiers = only ? [only] : ['ez', 'res', 'com']
    return `<div class="tgrid${only ? ' one' : ''}" style="--cols:${tiers.length}"><div class="tg-head"><span></span>${tiers.map((t) => `<span>${TIERS[t].name}${only ? '' : `<small>${TIERS[t].sub}</small>`}</span>`).join('')}</div>
      ${GRID_ROWS.map((r) => `<div class="tg-row"><span class="tg-l">${r.label}</span>${tiers.map((t) => { const [k, v] = TIERS[t].grid[r.key]; return `<span class="tg-c c-${k}">${v}</span>` }).join('')}</div>`).join('')}</div>`
  }

  /* ---------------- views ---------------- */
  function viewQueue() {
    crumbs([['Applications', '#/']])
    const waiting = CASES.filter((c) => nextTask(c)).length
    const ez = CASES.filter((c) => gate(c).yes).length
    const exam = CASES.filter((c) => c.tier === 'com').length
    const avg = Math.round(CASES.reduce((a, c) => a + c.agentSecs, 0) / CASES.length)
    return `
      <div class="eyebrow">PLI WORKSPACE · INTAKE QUEUE</div>
      <div class="title-row"><h1>Today's applications</h1><button class="btn" data-act="reset">${icon('reset', 16)}Reset demo</button></div>
      <div class="banner">${icon('help', 16)}<span>Agents pre-check every new application. Anything they are not sure about, or that carries structure, fire or zoning risk, comes to you. Fictional cases, not live City records.</span></div>
      <div class="stats">
        <div class="stat"><span>Waiting on staff</span><b>${waiting}</b></div>
        <div class="stat"><span>Emailed by agent (EZ policy)</span><b>${ez}</b></div>
        <div class="stat"><span>Need an examiner</span><b>${exam}</b></div>
        <div class="stat"><span>Average agent pre-check</span><b>${avg} s</b><small>simulated</small></div>
      </div>
      <div class="card flush">
        <table class="qtable">
          <thead><tr><th>Application</th><th>Permit</th><th>Risk tier</th><th>Received</th><th>Agent pre-check</th><th>Status</th><th>Next step</th><th></th></tr></thead>
          <tbody>${CASES.map((c) => {
            const g = gate(c), k = counts(c), st = status(c), n = nextTask(c)
            return `<tr data-href="#/case/${c.id}/review" tabindex="0">
              <td><b>${esc(c.address)}</b><small>${c.id} · ${esc(c.type)}</small></td>
              <td>${esc(c.permit)}</td>
              <td>${tierTag(c.tier)}</td>
              <td>${c.received}</td>
              <td>${k.found} of ${c.items.length} checks passed${g.yes ? '' : `<small>${g.fails} gate ${g.fails > 1 ? 'rules' : 'rule'} failed</small>`}</td>
              <td>${statusTag(st)}</td>
              <td>${n ? esc(n.label) : '<span class="muted">Nothing for staff</span>'}</td>
              <td class="go">${icon('chevron', 16)}</td></tr>`
          }).join('')}</tbody>
        </table>
      </div>`
  }

  function viewCase(c, tab) {
    const T = TIERS[c.tier]
    const g = gate(c), k = counts(c), st = status(c)
    crumbs([['Applications', '#/'], [T.name, '#/'], [c.id, '']])
    const tabs = [['review', 'Intake review'], ['documents', 'Documents', c.docs.length], ['run', 'Agent run'], ['log', 'Activity log']]
    let body = ''
    if (tab === 'documents') body = tabDocs(c)
    else if (tab === 'run') body = tabRun(c)
    else if (tab === 'log') body = tabLog(c)
    else body = tabReview(c, g, k)
    return `
      <div class="eyebrow">${T.name.toUpperCase()} · INTAKE REVIEW ${statusTag(st)}</div>
      <div class="title-row"><h1>${esc(c.address)}</h1><a class="btn" href="#/case/${c.id}/run">${icon('agents', 16)}See the agent run</a></div>
      <div class="meta"><b>${c.id}</b><span>${esc(c.use)}</span><span>${esc(c.permit)}</span><span>Received ${c.received}</span></div>
      <nav class="tabs">${tabs.map(([key, label, n]) => `<a href="#/case/${c.id}/${key}" class="${tab === key ? 'on' : ''}">${label}${n ? `<span class="n">${n}</span>` : ''}</a>`).join('')}</nav>
      ${body}`
  }

  function stepper(c, g) {
    const n = nextTask(c)
    const steps = g.yes
      ? [['Agent pre-check', `Done in ${c.agentSecs} s`], ['Applicant emailed', 'By agent, EZ policy'], ['Issue permit', isDone(c, 'issue') ? 'Done by staff' : 'Staff']]
      : [['Agent pre-check', `Done in ${c.agentSecs} s`], ['Staff review', n && n.key !== 'send' ? 'In progress' : 'Done'], ['Applicant emailed', isDone(c, 'send') ? 'Approved by staff' : 'After staff approve']]
    const cur = g.yes ? (isDone(c, 'issue') ? 3 : 2) : !n ? 3 : n.key === 'send' ? 2 : 1
    return `<div class="card"><div class="eyebrow sm">INTAKE STEPS</div><div class="stepper">${steps.map(([a, b], i) => `<div class="stp ${i < cur ? 'done' : i === cur ? 'cur' : ''}"><span class="num">${i < cur ? icon('check', 14) : i + 1}</span><span><b>${a}</b><small>${b}</small></span></div>`).join('')}</div></div>`
  }

  function tabReview(c, g, k) {
    const attention = [
      ...c.items.filter((i) => i.status !== 'Found').map((i) => ({ kind: i.status, title: i.title || i.text, body: i.finding, file: i.where, cite: i.cite, conf: i.conf })),
      ...c.flags.map((f) => ({ kind: f.kind, title: f.title, body: f.text, flag: true })),
    ]
    const n = nextTask(c)
    const drafted = g.yes || isDone(c, 'draft')
    const sent = g.yes || isDone(c, 'send')
    const email = drafted
      ? `<div class="email"><div class="ehead"><span>To: applicant on file</span><span class="mono">fill_template("${c.template}")</span></div><div class="esubj">${esc(c.email.subject)}</div><pre class="ebody">${esc(c.email.body)}</pre>
         <div class="efoot">${sent ? (g.yes ? `${icon('check', 14)} Sent by the agent under the EZ policy (demo: nothing leaves this page)` : `${icon('check', 14)} Approved and sent by staff at ${done[c.id].send} (demo)`) : `${icon('clock', 14)} Draft. Waiting for staff approval.`}</div></div>`
      : `<p class="muted">No draft yet. ${TIERS[c.tier].name} emails need staff approval, so the Drafter agent writes one only when you ask.</p>`
    return `
      <div class="case-grid">
        <div class="col">
          ${stepper(c, g)}
          <div class="card rec ${g.yes ? 'yes' : 'no'}">
            <div class="rec-head"><span class="eyebrow sm">AGENT RECOMMENDATION</span><span class="muted small">Policy gate · fixed rules, no model</span></div>
            <h2>${g.yes ? 'Packet complete. Email sent, ready to issue.' : c.tier === 'com' ? 'Route to staff and an examiner' : 'Route to staff before contacting the applicant'}</h2>
            <ul class="rules">${g.rules.map((r) => `<li class="${r.pass ? 'pass' : 'fail'}">${icon(r.pass ? 'check' : 'x', 16)}<span>${esc(r.label)}<small>${esc(r.note)}</small></span></li>`).join('')}</ul>
          </div>
          <div class="attn ${attention.length ? '' : 'clear'}">
            <div class="attn-head"><div><div class="eyebrow sm gold">WHAT NEEDS ATTENTION</div><h2>${attention.length ? `${attention.length} ${attention.length > 1 ? 'findings need' : 'finding needs'} a person` : 'Nothing needs attention'}</h2></div><span class="count">${attention.length ? attention.length + ' open' : 'All clear'}</span></div>
            <p class="small muted"><i class="dot ok"></i>${k.found} of ${c.items.length} checks passed · ${esc(c.checklist)} (demo requirements, not City policy)</p>
            ${attention.length ? `<div class="findings">${attention.map((f) => `<div class="finding f-${f.kind.toLowerCase()}">
              <div class="f-kind">${icon(f.kind === 'Missing' ? 'x' : f.kind === 'Unreadable' ? 'clock' : 'alert', 15)}${f.flag ? f.kind.toUpperCase() + ' · EXAMINER' : f.kind.toUpperCase() + (f.kind === 'Unreadable' ? ' · STAFF REVIEW REQUIRED' : '')}</div>
              <h3>${esc(f.flag ? f.title : f.title)}</h3><p>${esc(f.body)}</p>
              ${f.file ? `<div class="f-src">${icon('file', 14)}<span>${esc(f.file)}</span></div><div class="f-cite">Requirement ${f.cite} · agent confidence ${f.conf.toFixed(2)}</div>` : ''}
            </div>`).join('')}</div>` : ''}
          </div>
          <div class="card">
            <div class="card-head"><h2>Checklist</h2><span class="muted small">Checker agent · cites from the code library</span></div>
            <table class="tbl"><thead><tr><th>Requirement</th><th>Result</th><th>Confidence</th><th>Rule</th></tr></thead><tbody>
              ${c.items.map((i) => `<tr><td>${esc(i.text)}<small>${esc(i.where)}</small></td><td><span class="res r-${i.status.toLowerCase()}"><i></i>${i.status}</span></td><td>${conf(i.conf)}</td><td class="mono">${i.cite}</td></tr>`).join('')}
            </tbody></table>
          </div>
          <div class="card">
            <div class="card-head"><h2>Message to applicant</h2><span class="muted small">Drafter agent · approved template only</span></div>
            ${email}
          </div>
        </div>
        <aside class="rail">
          <div class="card tasks">
            <div class="card-head"><h2>Your next steps</h2></div>
            <ol>${c.tasks.map((t) => {
              const d = isDone(c, t.key)
              const isNext = n && n.key === t.key
              return `<li class="${d ? 'done' : isNext ? 'next' : ''}"><span class="tk">${d ? icon('check', 14) : ''}</span><div class="tbody"><span>${esc(t.label)}</span>${d ? `<small>${esc(t.done)} · ${done[c.id][t.key]}</small>` : ''}${isNext ? `<button class="btn primary sm" data-task="${t.key}">${t.agent ? 'Ask the agent' : t.key === 'send' ? 'Approve and send' : t.key === 'issue' ? 'Issue permit' : 'Mark done'}</button>` : ''}</div></li>`
            }).join('')}</ol>
            ${!n ? `<p class="small muted">Nothing left for staff on this application.</p>` : ''}
          </div>
          <div class="card">
            <div class="card-head"><h2>Who decides</h2><span class="muted small">${TIERS[c.tier].name}</span></div>
            ${tierGrid(c.tier)}
            <a class="link small" href="#/agents">${icon('arrow', 14)}Compare all three tiers</a>
          </div>
          <div class="card">
            <div class="card-head"><h2>Agent team on this file</h2></div>
            <ul class="team">${['reader', 'sorter', 'checker', 'gate', 'drafter'].map((a) => `<li><span class="av k-${AGENTS[a].kind}">${AGENTS[a].name[0]}</span><span><b>${AGENTS[a].name}</b><small>${AGENTS[a].sub}</small></span><span class="tstat">${teamLine(c, a, g, k)}</span></li>`).join('')}</ul>
            <a class="link small" href="#/case/${c.id}/run">${icon('arrow', 14)}See every handoff and tool call</a>
          </div>
        </aside>
      </div>`
  }
  function teamLine(c, a, g, k) {
    if (a === 'reader') return `${pages(c)} pages`
    if (a === 'sorter') return TIERS[c.tier].name
    if (a === 'checker') return `${k.found}/${c.items.length} passed`
    if (a === 'gate') return g.yes ? 'Yes' : `No (${g.fails})`
    if (a === 'drafter') return g.yes || isDone(c, 'draft') ? 'Drafted' : 'Waiting'
  }

  function tabDocs(c) {
    return `<div class="card flush"><table class="tbl pad"><thead><tr><th>File</th><th>Type</th><th>Pages</th><th>Read by</th><th>Read confidence</th></tr></thead><tbody>
      ${c.docs.map((d) => `<tr><td class="mono">${icon('file', 14)} ${esc(d.file)}</td><td>${d.kind}</td><td>${d.pages}</td><td>Reader agent${d.ocr ? ' + ocr_pdf()' : ''}</td><td>${conf(d.conf)}</td></tr>`).join('')}
      </tbody></table></div><p class="small muted">Files are fictional test packets. Confidence below ${TH.toFixed(2)} is sent to staff by the policy gate.</p>`
  }

  let seqUpto = Infinity
  function tabRun(c) {
    const steps = runSteps(c)
    const upto = Math.min(seqUpto, steps.length)
    return `<div class="card run">
      <div class="card-head"><div><h2>How the agents handled this application</h2><p class="small muted">Each arrow is a handoff or a tool call. The orchestrator and the policy gate are plain code; the agents are models with a fixed tool list.</p></div>
      <div class="run-ctrl"><button class="btn" data-act="replay">${icon('play', 14)}Replay</button><button class="btn" data-act="present">${icon('screen', 14)}Present</button></div></div>
      <div class="seq-wrap" id="seqwrap">${seqSVG(steps, upto)}</div>
      <div class="legend"><span><i class="lg agent"></i>Agent (model)</span><span><i class="lg harness"></i>Harness code (no model)</span><span><i class="lg person"></i>A person</span><span><i class="lg bad"></i>Something the gate will stop</span></div>
    </div>`
  }

  function tabLog(c) {
    const rows = []
    runSteps(c).forEach((s) => s.msgs.forEach((m) => { if (!m.pending) rows.push({ s: s.title, ...m }) }))
    return `<div class="card flush"><table class="tbl pad log"><thead><tr><th>Time</th><th>Step</th><th>From</th><th>To</th><th>Call</th><th>Result</th></tr></thead><tbody>
      ${rows.map((r) => `<tr class="${r.human ? 'human' : ''}"><td class="mono">${r.human ? 'staff' : '+' + r.t.toFixed(1) + 's'}</td><td>${r.s}</td><td>${AGENTS[r.from].name}</td><td>${r.from === r.to ? 'tool' : AGENTS[r.to].name}</td><td class="mono">${esc(r.label)}</td><td class="${r.bad ? 'bad' : ''}">${esc(r.note || (r.ret ? 'returned' : ''))}</td></tr>`).join('')}
      </tbody></table></div><p class="small muted">Agent timings are simulated for the demo.</p>`
  }

  function viewAgents() {
    crumbs([['How the agents work', '']])
    return `
      <div class="eyebrow">PLI WORKSPACE · SYSTEM</div>
      <div class="title-row"><h1>How the agents work</h1></div>
      <div class="banner">${icon('shield', 16)}<span>A team of narrow agents, each with its own short tool list, run by an orchestrator inside a harness. A fixed-rule gate decides when a person must step in. No agent can approve or issue.</span></div>
      <div class="card"><div class="sys-wrap">${systemSVG()}</div></div>
      <div class="two">
        <div class="card flush"><table class="tbl pad"><thead><tr><th>Part</th><th>Runs on</th><th>Job</th><th>Tools</th></tr></thead><tbody>
          ${['orch', 'reader', 'sorter', 'checker', 'gate', 'drafter', 'staff'].map((a) => `<tr><td><b>${AGENTS[a].name}</b></td><td>${AGENTS[a].sub}</td><td>${AGENTS[a].job}</td><td class="mono">${(AGENTS[a].tools || []).join('<br>') || (a === 'orch' ? 'route_to_staff()<br>send_email()' : '')}</td></tr>`).join('')}
          <tr class="blocked"><td>${icon('lock', 14)} <span class="mono">approve_permit()</span></td><td colspan="3">Not given to any agent. Approving or issuing is always a person.</td></tr>
        </tbody></table></div>
        <div class="card"><div class="card-head"><h2>Higher risk, more human review</h2></div>${tierGrid()}</div>
      </div>
      <div class="card"><div class="card-head"><h2>Watch one application go through</h2></div>
        <div class="pick">${CASES.map((c) => `<a class="pick-i" href="#/case/${c.id}/run">${tierTag(c.tier)}<b>${esc(c.address)}</b><small>${esc(c.type)} · ${gate(c).yes ? 'agents finish alone' : 'stops at the gate'}</small></a>`).join('')}</div>
      </div>
      <p class="small muted">Model choices are the team's proposal. Fictional data throughout.</p>`
  }

  function viewLibrary() {
    crumbs([['Requirements library', '']])
    return `
      <div class="eyebrow">PLI WORKSPACE · REQUIREMENTS</div>
      <div class="title-row"><h1>Requirements library</h1></div>
      <div class="banner">${icon('help', 16)}<span>Demo checklists, versioned so every finding cites the exact rule used. These are not City policy.</span></div>
      ${CASES.map((c) => `<div class="card"><div class="card-head"><h2>${esc(c.checklist)}</h2>${tierTag(c.tier)}</div>
        <table class="tbl"><thead><tr><th>Rule</th><th>Requirement</th></tr></thead><tbody>${c.items.map((i) => `<tr><td class="mono">${i.cite}</td><td>${esc(i.text)}</td></tr>`).join('')}</tbody></table></div>`).join('')}`
  }

  /* ---------------- router ---------------- */
  let current = { name: 'queue' }
  function route() {
    const h = location.hash.replace(/^#\/?/, '')
    const [a, b, c] = h.split('/')
    let html
    if (a === 'case' && byId[b]) { current = { name: 'case', c: byId[b], tab: c || 'review' }; html = viewCase(byId[b], current.tab) }
    else if (a === 'agents') { current = { name: 'agents' }; html = viewAgents() }
    else if (a === 'library') { current = { name: 'library' }; html = viewLibrary() }
    else { current = { name: 'queue' }; html = viewQueue() }
    $('#view').innerHTML = html
    document.querySelectorAll('.nav a').forEach((n) => n.classList.toggle('on', n.dataset.nav === (current.name === 'case' ? 'queue' : current.name)))
    const cc = current.c || CASES[1]
    $('#side-case').innerHTML = CASES.map((x) => `<a href="#/case/${x.id}/review" class="${current.c === x ? 'on' : ''}"><i class="dot st-${status(x).cls}"></i><span>${esc(x.address)}<small>${x.id} · ${TIERS[x.tier].name}</small></span></a>`).join('')
    $('#queue-count').textContent = CASES.filter((x) => nextTask(x)).length
    document.body.classList.remove('present')
    bind()
    if (current.name === 'case' && current.tab === 'run' && presentPending) { presentPending = false; startPresent() }
  }
  function bind() {
    document.querySelectorAll('[data-href]').forEach((r) => {
      r.addEventListener('click', () => (location.hash = r.dataset.href))
      r.addEventListener('keydown', (e) => { if (e.key === 'Enter') location.hash = r.dataset.href })
    })
    document.querySelectorAll('[data-task]').forEach((b) => b.addEventListener('click', () => doTask(current.c, b.dataset.task)))
    document.querySelectorAll('[data-act="reset"]').forEach((b) => b.addEventListener('click', resetDemo))
    const rp = $('[data-act="replay"]'); if (rp) rp.addEventListener('click', replay)
    const pr = $('[data-act="present"]'); if (pr) pr.addEventListener('click', startPresent)
  }

  /* ---------------- replay + present ---------------- */
  let timer = null, pIdx = 0, presentPending = false
  function showUpto(n) {
    document.querySelectorAll('#seqwrap [data-step]').forEach((e) => e.classList.toggle('hidden', +e.dataset.step >= n))
    const last = [...document.querySelectorAll(`#seqwrap .sq-msg[data-step="${n - 1}"]`)].pop()
    if (last && document.body.classList.contains('present')) last.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  function replay() {
    clearInterval(timer)
    const steps = runSteps(current.c)
    let i = 0
    showUpto(0)
    timer = setInterval(() => { i++; showUpto(i); if (i >= steps.length) clearInterval(timer) }, 900)
  }
  function startPresent() {
    if (!(current.name === 'case' && current.tab === 'run')) { presentPending = true; location.hash = `#/case/${(current.c || CASES[1]).id}/run`; return }
    clearInterval(timer)
    document.body.classList.add('present')
    const inner = $('.seq-inner')
    if (inner) inner.style.zoom = Math.max(1, Math.min(1.7, (window.innerWidth - 48) / parseInt(inner.style.width, 10))).toFixed(2)
    pIdx = 0
    showUpto(0)
    caption()
  }
  function caption() {
    const steps = runSteps(current.c)
    const s = steps[pIdx - 1]
    $('#cap-text').textContent = s ? s.narr : `${current.c.id}, ${current.c.address}: ${TIERS[current.c.tier].name}. Press the right arrow to start.`
    $('#cap-step').textContent = `${pIdx} / ${steps.length}`
    $('#cap-title').textContent = s ? `${pIdx}. ${s.title}` : 'Ready'
  }
  function pStep(d) {
    const steps = runSteps(current.c)
    pIdx = Math.max(0, Math.min(steps.length, pIdx + d))
    showUpto(pIdx)
    caption()
  }
  function endPresent() { document.body.classList.remove('present'); const inner = $('.seq-inner'); if (inner) inner.style.zoom = ''; showUpto(Infinity) }

  /* ---------------- toast ---------------- */
  let tt
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 2200) }

  /* ---------------- boot ---------------- */
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = icon(e.dataset.icon, +e.dataset.size || 18) + e.innerHTML))
    window.addEventListener('hashchange', route)
    $('#cap-next').addEventListener('click', () => pStep(1))
    $('#cap-prev').addEventListener('click', () => pStep(-1))
    $('#cap-exit').addEventListener('click', endPresent)
    document.addEventListener('keydown', (e) => {
      if (!document.body.classList.contains('present')) return
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); pStep(1) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); pStep(-1) }
      else if (e.key === 'Escape') endPresent()
    })
    if (/present=1/.test(location.search)) presentPending = true
    route()
  })
})()
