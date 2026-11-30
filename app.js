/* Permit Intake Agent: demo dashboard. Plain JavaScript, no build step. */
;(function () {
  const TH = 0.85 // gate threshold for "sure"
  const NS = 'http://www.w3.org/2000/svg'
  const $ = (s, r = document) => r.querySelector(s)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const pct = (x) => Math.round(x * 100) + '%'

  /* ---------- icons (24px stroke icons) ---------- */
  const ICON = {
    inbox: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6H3v-6l2-8Z"/>',
    read: '<path d="M14 2H5v20h14V7l-5-5Z"/><path d="M14 2v5h5"/><circle cx="11" cy="14" r="3"/><path d="m13.2 16.2 2.3 2.3"/>',
    sort: '<path d="M3 6h18M6 12h12M10 18h4"/>',
    check: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
    draft: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7Z"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    stamp: '<path d="M9 3h6v5l3 4H6l3-4V3Z"/><path d="M4 16h16v3H4z"/>',
    play: '<path d="M7 4v16l13-8L7 4Z"/>',
    pause: '<path d="M7 4h4v16H7zM14 4h4v16h-4z"/>',
    next: '<path d="M5 4v16l10-8L5 4Z"/><path d="M19 4v16"/>',
    prev: '<path d="M19 4v16L9 12l10-8Z"/><path d="M5 4v16"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    screen: '<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    ok: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="m6 6 12 12M6 18 18 6"/>',
    queue: '<rect x="3" y="4" width="18" height="4" rx="1"/><rect x="3" y="10" width="18" height="4" rx="1"/><rect x="3" y="16" width="18" height="4" rx="1"/>',
    log: '<path d="M4 6h16M4 10h16M4 14h10M4 18h7"/>',
    shield: '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  }
  const icon = (n, size = 18) =>
    `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`

  /* ---------- build the run for a case ---------- */
  function gateRules(c) {
    const T = TIERS[c.tier]
    const low = c.items.filter((i) => i.conf < TH)
    return [
      {
        label: `Every checklist item read with confidence ${TH.toFixed(2)} or higher`,
        pass: low.length === 0,
        note: low.length ? `${low.map((i) => i.cite).join(', ')} below ${TH.toFixed(2)}` : 'All items',
      },
      {
        label: 'No structure, fire or zoning item in the file',
        pass: c.flags.length === 0,
        note: c.flags.length ? c.flags.map((f) => f.kind).join(', ') : 'None found',
      },
      {
        label: `${T.name} lets the agent email the applicant`,
        pass: T.grid.email[0] === 'agent',
        note: T.grid.email[1],
      },
    ]
  }

  function buildSeq(c) {
    const T = TIERS[c.tier]
    const pages = c.docs.reduce((a, d) => a + d.pages, 0)
    const rules = gateRules(c)
    const yes = rules.every((r) => r.pass)
    const found = c.items.filter((i) => i.status === 'Found').length
    const missing = c.items.filter((i) => i.status === 'Missing').length
    const unsure = c.items.filter((i) => i.status === 'Not sure').length
    const words = c.email.body.split(/\s+/).length
    const S = []
    S.push({
      node: 'app', actor: 'system', title: 'New application',
      narr: `${c.id} arrives from OneStopPGH with ${c.docs.length} files and ${pages} pages.`,
      log: [{ who: 'OneStopPGH', kind: 'sys', call: `new_application("${c.id}")`, res: `${c.docs.length} files, ${pages} pages` }],
    })
    S.push({
      node: 'read', actor: 'agent', title: 'Read',
      narr: `Claude Sonnet 5.5 reads every PDF. ${c.docs.filter((d) => d.ocr).length ? 'Scanned pages go through the OCR tool first.' : 'No scanned pages, so no OCR call is needed.'}`,
      log: [
        ...c.docs.filter((d) => d.ocr).map((d) => ({ who: 'Tool', kind: 'tool', call: `ocr_pdf("${d.file}")`, res: `${d.pages} page, text confidence ${d.conf.toFixed(2)}` })),
        { who: 'Sonnet 5.5', kind: 'model', call: `read_files(${c.docs.length})`, res: `${pages} pages read, output fits schema` },
      ],
    })
    S.push({
      node: 'sort', actor: 'agent', title: 'Sort',
      narr: `Claude Haiku 5.5, a smaller and cheaper model, sorts the permit type. The zoning tool looks up the district on the City zoning map.`,
      log: [
        { who: 'Haiku 5.5', kind: 'model', call: 'classify_permit()', res: `${c.sort.type}, tier ${T.name}` },
        { who: 'Tool', kind: 'tool', call: `zoning_lookup("${c.address}")`, res: `district ${c.sort.zoning}` },
      ],
    })
    S.push({
      node: 'check', actor: 'agent', title: 'Check',
      narr: `Sonnet checks each item against the ${T.name} checklist. It can only cite rules it pulled from the versioned code library.`,
      log: [
        { who: 'Tool', kind: 'tool', call: `get_checklist("${c.checklist.split(',')[0]}")`, res: `${c.items.length} items` },
        { who: 'Tool', kind: 'tool', call: `search_code(${c.items.map((i) => '"' + i.cite + '"').join(', ')})`, res: `${c.items.length} rules cited` },
        { who: 'Sonnet 5.5', kind: 'model', call: 'check_items()', res: `${found} found, ${missing} missing, ${unsure} not sure` },
        ...c.flags.map((f) => ({ who: 'Sonnet 5.5', kind: 'model', call: `flag("${f.kind}")`, res: f.text })),
      ],
    })
    S.push({
      node: 'gate', actor: 'harness', title: 'Sure and low risk?', rules, yes,
      narr: yes
        ? 'A fixed rule, not a model, decides. All three rules pass, so the agent may draft and send.'
        : 'A fixed rule, not a model, decides. At least one rule fails, so the file goes to staff.',
      log: [
        ...rules.map((r) => ({ who: 'Harness', kind: 'rule', call: r.label, res: (r.pass ? 'pass' : 'fail') + ' · ' + r.note, pass: r.pass })),
        { who: 'Harness', kind: 'rule', call: 'gate()', res: yes ? 'Yes: draft' : 'No: route to staff', pass: yes },
      ],
    })
    const draftStep = (by) => ({
      node: 'draft', actor: 'agent', title: 'Draft', by,
      narr: by === 'staff'
        ? 'Staff ask the agent for a draft. It fills an approved template, and a person reads it before anything goes out.'
        : 'The agent drafts the email from an approved template. It cannot write free text outside the template.',
      log: [{ who: 'Sonnet 5.5', kind: 'tool', call: `fill_template("${c.template}")`, res: `${words} words, fits schema` }],
    })
    if (yes) {
      S.push(draftStep('agent'))
      S.push({
        node: 'send', actor: 'agent', title: 'Email to applicant',
        narr: `${T.name} is routine, so the agent sends the email. That is the only job it does alone.`,
        log: [{ who: 'Harness', kind: 'sys', call: 'send_email(template)', res: 'queued (demo: nothing is sent)' }],
      })
      S.push({
        node: 'issue', actor: 'staff', human: true, title: 'Issue the permit', action: 'Issue the permit',
        narr: 'Approving or issuing is always a person. Here a staff member issues the EZ Permit.',
        log: [{ who: 'Staff', kind: 'staff', call: 'issue_permit()', res: 'issued by staff (demo)' }],
      })
    } else {
      const reasons = rules.filter((r) => !r.pass).map((r) => r.label + ': ' + r.note)
      S.push({
        node: 'staff', actor: 'harness', title: 'Staff review',
        narr: `The harness calls route_to_staff() with the reasons attached. ${T.name} intake staff take over.`,
        log: [{ who: 'Harness', kind: 'tool', call: `route_to_staff("${T.name} intake")`, res: reasons.length + ' reasons attached' }],
      })
      if (c.tier === 'res') {
        S.push({
          node: 'staff', actor: 'staff', human: true, title: 'Review the ledger scan', action: 'Review the ledger scan',
          narr: 'A person opens the unreadable scan. The agent did not guess what it says. Staff decide to ask for a new copy and flag it to the examiner.',
          log: [{ who: 'Staff', kind: 'staff', call: 'review("Ledger_detail_scan.pdf")', res: 'unreadable, ask for a new copy; flag to examiner' }],
        })
      } else {
        S.push({
          node: 'staff', actor: 'staff', human: true, title: 'Confirm the checklist', action: 'Confirm the checklist',
          narr: 'For commercial work, a person confirms what the agent found before anything else happens.',
          log: [{ who: 'Staff', kind: 'staff', call: 'confirm_checklist()', res: 'C-05 missing, confirmed' }],
        })
        S.push({
          node: 'staff', actor: 'staff', human: true, title: 'Send to an examiner', action: 'Send fire and structure to an examiner',
          narr: 'Structure and fire are examiner only. The agent never reviews them.',
          log: [{ who: 'Staff', kind: 'staff', call: 'assign_examiner("Fire", "Structure")', res: 'assigned' }],
        })
      }
      S.push(draftStep('staff'))
      S.push({
        node: 'send', actor: 'staff', human: true, title: 'Approve and send', action: 'Approve and send the email',
        narr: 'Staff approve first. The email goes out only after a person presses approve.',
        log: [{ who: 'Staff', kind: 'staff', call: 'approve_draft()', res: 'sent to applicant (demo: nothing is sent)' }],
      })
    }
    // simulated timestamps
    let t = 0
    S.forEach((s) => s.log.forEach((l) => { t += s.human ? 4.0 : l.kind === 'model' ? 2.1 : 0.6; l.t = t }))
    return S
  }

  /* ---------- state ---------- */
  const SEQ = Object.fromEntries(CASES.map((c) => [c.id, buildSeq(c)]))
  const state = { ci: 1, prog: Object.fromEntries(CASES.map((c) => [c.id, 0])), playing: false, inspect: null, present: false }
  try {
    const h = new URLSearchParams(location.hash.slice(1))
    const k = { ez: 0, res: 1, com: 2 }[h.get('case')]
    if (k !== undefined) state.ci = k
    if (h.get('present') === '1') state.present = true
  } catch (e) {}
  const cur = () => CASES[state.ci]
  const seq = () => SEQ[cur().id]
  const pos = () => state.prog[cur().id] // number of steps done
  let timer = null

  function caseStatus(c) {
    const S = SEQ[c.id]
    const p = state.prog[c.id]
    if (p === 0) return { text: 'Not run yet', cls: 'idle' }
    const gate = S.find((s) => s.node === 'gate')
    const done = S.slice(0, p)
    if (p === S.length) return gate.yes ? { text: 'Issued by staff', cls: 'person' } : { text: 'Email approved by staff', cls: 'person' }
    if (!done.includes(gate)) return { text: 'Agent working', cls: 'agent' }
    if (gate.yes) return done.some((s) => s.node === 'send') ? { text: 'Emailed by agent', cls: 'agent' } : { text: 'Agent drafting', cls: 'agent' }
    return { text: 'With staff', cls: 'person' }
  }

  /* ---------- flowchart (SVG) ---------- */
  const N = {
    app: { x: 4, y: 128, w: 150, h: 88, pill: true, icon: 'inbox', title: 'New', title2: 'application' },
    read: { x: 184, y: 108, w: 144, h: 128, icon: 'read', title: 'Read', tools: ['ocr_pdf()'] },
    sort: { x: 344, y: 108, w: 144, h: 128, icon: 'sort', title: 'Sort', tools: ['zoning_lookup()'] },
    check: { x: 504, y: 108, w: 144, h: 128, icon: 'check', title: 'Check', tools: ['get_checklist()', 'search_code()'] },
    gate: { cx: 736, cy: 172, hw: 66, hh: 62 },
    draft: { x: 836, y: 108, w: 144, h: 128, icon: 'draft', title: 'Draft', tools: ['fill_template()'] },
    send: { x: 1036, y: 128, w: 184, h: 88, pill: true, icon: 'send', title: 'Email to', title2: 'applicant' },
    staff: { x: 646, y: 350, w: 180, h: 60, pill: true, human: true, icon: 'person', title: 'Staff review' },
    issue: { x: 1046, y: 350, w: 164, h: 60, pill: true, human: true, icon: 'stamp', title: 'Issue permit' },
  }
  const E = [
    ['app', 'read', 'M154 172 H184'],
    ['read', 'sort', 'M328 172 H344'],
    ['sort', 'check', 'M488 172 H504'],
    ['check', 'gate', 'M648 172 H670'],
    ['gate', 'draft', 'M802 172 H836'],
    ['draft', 'send', 'M980 172 H1036'],
    ['gate', 'staff', 'M736 234 V350', 'person'],
    ['staff', 'draft', 'M826 380 H908 V236', 'person dashed'],
    ['send', 'issue', 'M1128 216 V350', 'person'],
  ]
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag)
    for (const k in attrs) e.setAttribute(k, attrs[k])
    if (parent) parent.appendChild(e)
    return e
  }
  function text(parent, x, y, str, cls, anchor = 'start') {
    const t = el('text', { x, y, class: cls, 'text-anchor': anchor }, parent)
    t.textContent = str
    return t
  }
  function buildFlow() {
    const svg = $('#flow')
    svg.innerHTML = ''
    el('rect', { x: 164, y: 28, width: 836, height: 296, rx: 16, class: 'harness' }, svg)
    text(svg, 186, 58, 'HARNESS', 'lane strong')
    text(svg, 980, 58, 'only these tools · no approve tool · every call logged', 'lane', 'end')
    const defs = el('defs', {}, svg)
    ;['idle', 'lit', 'person'].forEach((k) => {
      const m = el('marker', { id: 'ah-' + k, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs)
      el('path', { d: 'M0 0 L10 5 L0 10 z', class: 'ah ah-' + k }, m)
    })
    E.forEach(([a, b, d, extra]) => {
      el('path', { d, id: `e-${a}-${b}`, class: 'edge ' + (extra || ''), 'marker-end': 'url(#ah-idle)' }, svg)
    })
    text(svg, 808, 160, 'Yes', 'edge-label')
    text(svg, 746, 300, 'No: route_to_staff()', 'edge-label person')
    text(svg, 834, 400, 'staff ask for a draft', 'edge-label person small')
    for (const k of ['app', 'read', 'sort', 'check', 'draft', 'send', 'staff', 'issue']) {
      const n = N[k]
      const g = el('g', { id: 'n-' + k, class: 'node' + (n.human ? ' human' : '') + (n.pill ? ' pill' : ''), tabindex: 0, role: 'button', 'aria-label': (n.title + ' ' + (n.title2 || '')).trim() }, svg)
      el('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: n.pill ? n.h / 2 : 10, class: 'box' }, g)
      const fo = (ic, x, y, s) => {
        const w = el('g', { transform: `translate(${x} ${y}) scale(${s / 24})`, class: 'nic' }, g)
        w.innerHTML = ICON[ic]
      }
      if (n.pill) {
        if (n.title2) {
          fo(n.icon, n.x + 20, n.y + n.h / 2 - 11, 22)
          text(g, n.x + 52, n.y + n.h / 2 - 4, n.title, 'ntitle sm')
          text(g, n.x + 52, n.y + n.h / 2 + 16, n.title2, 'ntitle sm')
        } else {
          fo(n.icon, n.x + 20, n.y + n.h / 2 - 11, 22)
          text(g, n.x + 52, n.y + n.h / 2 + 6, n.title, 'ntitle sm')
        }
      } else {
        const M = MODELS[k]
        fo(n.icon, n.x + 14, n.y + 14, 22)
        text(g, n.x + 44, n.y + 32, n.title, 'ntitle')
        text(g, n.x + 14, n.y + 62, M.model, 'nmodel')
        text(g, n.x + 14, n.y + 79, M.why, 'nwhy')
        n.tools.forEach((t, i) => text(g, n.x + 14, n.y + 104 + i * 17, t, 'ntool'))
      }
      const done = el('g', { class: 'donemark', transform: `translate(${n.pill ? n.x + n.w - 30 : n.x + n.w - 26} ${n.pill ? n.y - 9 : n.y + 10})` }, g)
      el('circle', { cx: 9, cy: 9, r: 9 }, done)
      el('path', { d: 'M5 9.5l2.6 2.6L13 6.6' }, done)
      g.addEventListener('click', () => inspect(k))
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter') inspect(k) })
    }
    // gate diamond
    const G = N.gate
    const g = el('g', { id: 'n-gate', class: 'node gate', tabindex: 0, role: 'button', 'aria-label': 'Gate: sure and low risk?' }, svg)
    el('polygon', { points: `${G.cx},${G.cy - G.hh} ${G.cx + G.hw},${G.cy} ${G.cx},${G.cy + G.hh} ${G.cx - G.hw},${G.cy}`, class: 'box' }, g)
    text(g, G.cx, G.cy - 4, 'Sure and', 'gtitle', 'middle')
    text(g, G.cx, G.cy + 16, 'low risk?', 'gtitle', 'middle')
    text(svg, G.cx, 92, 'No model', 'nmodel', 'middle')
    text(svg, G.cx, 108, 'fixed rules', 'nwhy', 'middle')
    g.addEventListener('click', () => inspect('gate'))
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') inspect('gate') })
  }
  function paintFlow() {
    const S = seq()
    const p = pos()
    const visited = S.slice(0, p).map((s) => s.node)
    const curNode = p > 0 ? S[p - 1].node : null
    const nextS = S[p]
    document.querySelectorAll('#flow .node').forEach((g) => {
      const k = g.id.slice(2)
      g.classList.toggle('done', visited.includes(k) && k !== curNode)
      g.classList.toggle('active', k === curNode)
      g.classList.toggle('waiting', !!(nextS && nextS.human && nextS.node === k && k !== curNode))
      g.classList.toggle('dim', p > 0 && !visited.includes(k) && !(nextS && nextS.node === k))
      g.classList.toggle('inspect', state.inspect === k)
    })
    const pairs = new Set()
    const dedup = visited.filter((v, i) => v !== visited[i - 1])
    for (let i = 1; i < dedup.length; i++) pairs.add(dedup[i - 1] + '-' + dedup[i])
    E.forEach(([a, b, , extra]) => {
      const e = $(`#e-${a}-${b}`)
      const lit = pairs.has(a + '-' + b)
      e.classList.toggle('lit', lit)
      e.setAttribute('marker-end', `url(#ah-${lit ? ((extra || '').includes('person') ? 'person' : 'lit') : 'idle'})`)
    })
    const gate = S.find((s) => s.node === 'gate')
    const gateDone = S.indexOf(gate) < p
    $('#n-gate').classList.toggle('yes', gateDone && gate.yes)
    $('#n-gate').classList.toggle('no', gateDone && !gate.yes)
  }

  /* ---------- panels ---------- */
  function renderQueue() {
    $('#queue').innerHTML = CASES.map((c, i) => {
      const T = TIERS[c.tier]
      const st = caseStatus(c)
      const S = SEQ[c.id]
      const p = state.prog[c.id]
      return `<button class="qitem${i === state.ci ? ' on' : ''}" data-i="${i}" aria-pressed="${i === state.ci}">
        <span class="qtop"><span class="qid">${c.id}</span><span class="qtier t-${c.tier}">${tierGlyph(c.tier)}${T.name}</span></span>
        <span class="qtitle">${esc(c.title)}</span>
        <span class="qaddr">${esc(c.address)} · received ${c.received}</span>
        <span class="qbar"><span style="width:${(p / S.length) * 100}%"></span></span>
        <span class="qstatus s-${st.cls}"><i></i>${st.text}</span>
      </button>`
    }).join('')
    document.querySelectorAll('.qitem').forEach((b) => b.addEventListener('click', () => selectCase(+b.dataset.i)))
  }
  function tierGlyph(t) {
    const fill = { ez: '#E7EDF7', res: '#C9D4EA', com: '#253A76' }[t]
    const h = { ez: 8, res: 11, com: 14 }[t]
    return `<svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><rect x="1" y="${14 - h}" width="10" height="${h}" rx="1" fill="${fill}" stroke="#253A76" stroke-width="1"/></svg>`
  }

  function renderHeader() {
    const c = cur()
    const T = TIERS[c.tier]
    const p = pos()
    const S = seq()
    $('#case-id').textContent = c.id
    $('#case-title').textContent = c.title
    $('#case-meta').innerHTML = `${esc(c.address)} · ${esc(c.applicant)} · received ${c.received} · <span class="tiername">${T.name}</span>, ${T.sub.toLowerCase()}`
    $('#stepcount').textContent = `Step ${p} of ${S.length}`
    $('#playbtn').innerHTML = icon(state.playing ? 'pause' : 'play', 16) + `<span>${state.playing ? 'Pause' : p === S.length ? 'Replay' : 'Run agent'}</span>`
    $('#prevbtn').disabled = p === 0
    $('#nextbtn').disabled = p === S.length
  }

  function stepForNode(k) {
    const S = seq()
    const p = pos()
    for (let i = p - 1; i >= 0; i--) if (S[i].node === k) return S[i]
    return null
  }

  function renderDetail() {
    const c = cur()
    const S = seq()
    const p = pos()
    const T = TIERS[c.tier]
    let s = state.inspect ? stepForNode(state.inspect) : p > 0 ? S[p - 1] : null
    const box = $('#detail')
    if (!s) {
      const k = state.inspect
      box.innerHTML = `<div class="dhead"><h3>${k ? 'Not reached yet' : 'Ready to run'}</h3></div>
        <p class="lead">${k ? 'This step has not run for this application yet.' : `Press <b>Run agent</b> to watch ${c.id} move through the agent, or <b>Next step</b> to go one step at a time.`}</p>
        <div class="docs">${c.docs.map((d) => `<div class="doc">${icon('read', 16)}<span>${esc(d.file)}</span><small>${d.kind} · ${d.pages} ${d.pages > 1 ? 'pages' : 'page'}</small></div>`).join('')}</div>`
      return
    }
    const who = { agent: 'Agent', harness: 'Harness', staff: 'Staff', system: 'OneStopPGH' }[s.actor]
    const M = MODELS[s.node]
    let body = ''
    if (s.node === 'app') {
      body = `<div class="docs">${c.docs.map((d) => `<div class="doc">${icon('read', 16)}<span>${esc(d.file)}</span><small>${d.kind} · ${d.pages} ${d.pages > 1 ? 'pages' : 'page'}</small></div>`).join('')}</div>`
    } else if (s.node === 'read') {
      body = `<table class="tbl"><thead><tr><th>File</th><th>Type</th><th>OCR</th><th>Read confidence</th></tr></thead><tbody>${c.docs
        .map((d) => `<tr><td class="mono">${esc(d.file)}</td><td>${d.kind}</td><td>${d.ocr ? 'ocr_pdf()' : 'Not needed'}</td><td>${meter(d.conf)}</td></tr>`).join('')}</tbody></table>`
    } else if (s.node === 'sort') {
      body = `<dl class="kv"><dt>Permit type</dt><dd>${esc(c.sort.type)}</dd><dt>Tier</dt><dd>${T.name} <span class="muted">(${T.sub.toLowerCase()})</span></dd><dt>Zoning district</dt><dd>${esc(c.sort.zoning)} <span class="muted">from zoning_lookup()</span></dd><dt>Confidence</dt><dd>${meter(c.sort.conf)}</dd></dl>`
    } else if (s.node === 'check') {
      body = `<p class="muted small">${esc(c.checklist)}, from get_checklist()</p>
        <table class="tbl"><thead><tr><th>Requirement</th><th>Result</th><th>Confidence</th><th>Rule</th></tr></thead><tbody>${c.items
          .map((i) => `<tr><td>${esc(i.text)}<small>${esc(i.where)}</small></td><td><span class="res r-${i.status.replace(' ', '-').toLowerCase()}"><i></i>${i.status}</span></td><td>${meter(i.conf)}</td><td class="mono">${i.cite}</td></tr>`).join('')}</tbody></table>
        ${c.flags.length ? `<div class="flags">${c.flags.map((f) => `<div class="flag"><b>${f.kind}</b> ${esc(f.text)}</div>`).join('')}</div>` : ''}`
    } else if (s.node === 'gate') {
      body = `<ul class="rules">${s.rules.map((r) => `<li class="${r.pass ? 'pass' : 'fail'}">${icon(r.pass ? 'ok' : 'x', 16)}<span>${esc(r.label)}<small>${esc(r.note)}</small></span></li>`).join('')}</ul>
        <div class="verdict ${s.yes ? 'yes' : 'no'}">${s.yes ? 'Yes. The agent may draft and send.' : 'No. <span class="mono">route_to_staff()</span> with the reasons above.'}</div>`
    } else if (s.node === 'draft' || (s.node === 'send')) {
      body = emailCard(c, s.node === 'send')
    } else if (s.node === 'staff') {
      const gate = S.find((x) => x.node === 'gate')
      body = `<p class="small muted">Why it came to staff</p><ul class="rules">${gate.rules.filter((r) => !r.pass).map((r) => `<li class="fail">${icon('x', 16)}<span>${esc(r.label)}<small>${esc(r.note)}</small></span></li>`).join('')}</ul>`
    } else if (s.node === 'issue') {
      body = `<div class="verdict person">Permit issued by a staff member (demo). The agent has no tool that can approve or issue.</div>`
    }
    box.innerHTML = `<div class="dhead"><h3>${esc(s.title)}</h3><span class="who w-${s.actor}">${who}${M && s.actor === 'agent' ? ' · ' + M.model : ''}${s.by === 'staff' ? ' · asked by staff' : ''}</span></div>
      <p class="lead">${esc(s.narr)}</p>${body}`
  }
  function meter(x) {
    const ok = x >= TH
    return `<span class="meter${ok ? '' : ' low'}"><span style="width:${x * 100}%"></span></span><span class="mval${ok ? '' : ' low'}">${x.toFixed(2)}</span>`
  }
  function emailCard(c, sent) {
    return `<div class="email"><div class="ehead"><span>To: applicant on file</span><span class="mono">fill_template("${c.template}")</span></div>
      <div class="esubj">${esc(c.email.subject)}</div><pre class="ebody">${esc(c.email.body)}</pre>
      <div class="efoot">${sent ? 'Marked as sent (demo: no email leaves this page)' : 'Draft only. Not sent.'}</div></div>`
  }

  function renderHuman() {
    const S = seq()
    const p = pos()
    const n = S[p]
    const box = $('#human')
    if (n && n.human) {
      box.hidden = false
      box.innerHTML = `<div class="hlabel">${icon('person', 18)}<span><b>Your turn, staff.</b> ${esc(n.narr)}</span></div><button class="btn gold" id="humanbtn">${esc(n.action)}</button>`
      $('#humanbtn').addEventListener('click', () => advance(true))
    } else box.hidden = true
  }

  function renderGrid() {
    const c = cur()
    const S = seq()
    const p = pos()
    const curNode = p > 0 ? S[p - 1].node : null
    const rowFor = { app: null, read: 'read', sort: 'read', check: 'check', gate: 'risk', draft: 'email', send: 'email', staff: c.tier === 'com' ? 'risk' : 'check', issue: 'issue' }
    const activeRow = curNode ? rowFor[curNode] : null
    const tiers = ['ez', 'res', 'com']
    $('#grid').innerHTML = `<div class="g-head"><span></span>${tiers.map((t) => `<span class="${t === c.tier ? 'on' : ''}">${tierGlyph(t)}${TIERS[t].name}</span>`).join('')}</div>
      ${GRID_ROWS.map((r) => `<div class="g-row${r.key === activeRow ? ' active' : ''}"><span class="g-label">${r.label}</span>${tiers
        .map((t) => { const [k, v] = TIERS[t].grid[r.key]; return `<span class="cell c-${k}${t === c.tier ? ' on' : ''}">${v}</span>` }).join('')}</div>`).join('')}`
  }

  function renderHarness() {
    const S = seq()
    const p = pos()
    const used = {}
    S.slice(0, p).forEach((s) => s.log.forEach((l) => { const m = l.call.match(/^([a-z_]+)\(/); if (m) used[m[1] + '()'] = (used[m[1] + '()'] || 0) + 1 }))
    $('#tools').innerHTML = TOOLS.map((t) => `<li><span class="mono">${t.name}</span><span class="muted">${t.source}</span><span class="cnt${used[t.name] ? ' on' : ''}">${used[t.name] ? used[t.name] + '×' : '·'}</span></li>`).join('') +
      `<li class="blocked">${icon('lock', 14)}<span class="mono">approve_permit()</span><span class="muted">Not available to the agent</span></li>`
  }

  function renderLog() {
    const S = seq()
    const p = pos()
    const rows = []
    S.slice(0, p).forEach((s) => s.log.forEach((l) => rows.push(l)))
    $('#logcount').textContent = rows.length ? `${rows.length} calls logged` : 'Nothing yet'
    $('#log').innerHTML = rows.length
      ? rows.map((l, i) => `<li class="k-${l.kind}${i === rows.length - 1 ? ' new' : ''}"><span class="lt">+${l.t.toFixed(1)}s</span><span class="lw">${esc(l.who)}</span><span class="lc mono">${esc(l.call)}</span><span class="lr${l.pass === false ? ' bad' : ''}">${esc(l.res)}</span></li>`).join('')
      : '<li class="empty">Run the agent to see every model call, tool call and rule check here.</li>'
    const lg = $('#log')
    lg.scrollTop = lg.scrollHeight
  }

  function renderStats() {
    let runs = 0, agentSent = 0, staff = 0, calls = 0
    CASES.forEach((c) => {
      const S = SEQ[c.id]
      const p = state.prog[c.id]
      if (p === S.length) runs++
      const done = S.slice(0, p)
      if (done.some((s) => s.node === 'send' && s.actor === 'agent')) agentSent++
      if (done.some((s) => s.node === 'staff')) staff++
      done.forEach((s) => (calls += s.log.length))
    })
    $('#stats').innerHTML = [
      ['Runs finished', runs + ' of ' + CASES.length],
      ['Emailed by the agent alone', agentSent],
      ['Sent to staff', staff],
      ['Calls logged', calls],
    ].map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`).join('')
  }

  function renderCaption() {
    const S = seq()
    const p = pos()
    const s = p > 0 ? S[p - 1] : null
    $('#caption-text').textContent = s ? s.narr : `${cur().id}: ${cur().title}, ${TIERS[cur().tier].name}. Press the right arrow to start.`
    $('#caption-step').textContent = `${p} / ${S.length}`
  }

  function render() {
    document.body.classList.toggle('present', state.present)
    renderQueue(); renderHeader(); paintFlow(); renderDetail(); renderHuman(); renderGrid(); renderHarness(); renderLog(); renderStats(); renderCaption()
  }

  /* ---------- actions ---------- */
  function advance(byHuman) {
    const S = seq()
    const id = cur().id
    if (state.prog[id] >= S.length) return stop()
    const next = S[state.prog[id]]
    if (next.human && state.playing && !byHuman) return stop() // wait for a person
    state.prog[id]++
    state.inspect = null
    render()
    if (state.prog[id] >= S.length) stop()
  }
  function back() {
    const id = cur().id
    if (state.prog[id] > 0) state.prog[id]--
    state.inspect = null
    stop()
    render()
  }
  function play() {
    const id = cur().id
    if (state.prog[id] >= seq().length) state.prog[id] = 0
    state.playing = true
    render()
    tick()
  }
  function tick() {
    clearTimeout(timer)
    if (!state.playing) return
    const S = seq()
    const p = pos()
    if (p >= S.length || (S[p] && S[p].human)) return stop()
    timer = setTimeout(() => { advance(false); tick() }, p === 0 ? 300 : 1500)
  }
  function stop() { state.playing = false; clearTimeout(timer); render() }
  function selectCase(i) { stop(); state.ci = i; state.inspect = null; render() }
  function inspect(k) { state.inspect = state.inspect === k ? null : k; render() }
  function resetAll() { stop(); CASES.forEach((c) => (state.prog[c.id] = 0)); state.inspect = null; render() }

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = icon(e.dataset.icon, +e.dataset.size || 18) + e.innerHTML))
    buildFlow()
    $('#playbtn').addEventListener('click', () => (state.playing ? stop() : play()))
    $('#nextbtn').addEventListener('click', () => { stop(); advance(true) })
    $('#prevbtn').addEventListener('click', back)
    $('#resetbtn').addEventListener('click', resetAll)
    $('#presentbtn').addEventListener('click', () => { state.present = !state.present; render() })
    $('#cap-next').addEventListener('click', () => { stop(); advance(true) })
    $('#cap-prev').addEventListener('click', back)
    $('#cap-exit').addEventListener('click', () => { state.present = false; render() })
    document.addEventListener('keydown', (e) => {
      if (e.target.closest('input,textarea')) return
      if (e.key === 'ArrowRight' || (e.key === ' ' && state.present)) { e.preventDefault(); stop(); advance(true) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); back() }
      else if (e.key === '1' || e.key === '2' || e.key === '3') selectCase(+e.key - 1)
      else if (e.key.toLowerCase() === 'p') { state.present = !state.present; render() }
      else if (e.key === 'Escape' && state.present) { state.present = false; render() }
      else if (e.key.toLowerCase() === 'r') resetAll()
    })
    render()
  })
})()
