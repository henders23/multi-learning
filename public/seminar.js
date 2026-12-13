import { lessons, roles, phases, reactions, verdicts } from './lessons.js'
import { print, orbits } from './prints.js'
import { readFile } from './reading.js'
const colours = ['#166458', '#915125', '#86436a', '#395b9b', '#674b96', '#385d61']
const phaseGuide = [
  'Prepare on your own. Only you can see your notes until the host reveals them.',
  'Read a different role’s notes. Ask a question or extend an idea.',
  'Open a note and choose Present to bring the group to that passage.',
  'Find a question or challenge. Use evidence to reply before you agree.',
  'Combine your ideas. Choose a section of the group summary to write.',
  'Record a private reflection. Download your notes before leaving.',
]
export function seminar({ $, main, dialog, notify, popup, nameField, esc, icon, btn, write }) {
  const query = new URLSearchParams(location.search)
  const action = (name, text, cls = '', key = '', extra = '') =>
    `<button type="button" class="${cls}" data-lesson="${name}" data-key="${key}" ${extra}>${text}</button>`
  const arrow = icon('arrow-right', 17)
  const hint = (str) => `<small>${str}</small>`
  const get = (id) => lessons.find((a) => a.id === id)
  const tone = (a) => `style="--tone:${a.ink};--wash:${a.paper}"`
  const steps = (a) => `<ol>${a.steps.map((s) => '<li>' + s + '</li>').join('')}</ol>`
  const navigation = () =>
    `<div class="collections"><a href="/" ${!location.search.includes('games') ? 'aria-current="page"' : ''}>Interactive lessons</a><a href="/?games" ${location.search.includes('games') ? 'aria-current="page"' : ''}>Games</a></div>`
  function collection() {
    if (location.search.includes('games')) return ''
    return `<section class="feature"><div><div class="overline">${icon('book-open', 17)} Academic reading circles</div><h1>Circles</h1><p>${lessons[0].intro}</p>${action('setup', 'Open Circles ' + arrow, '', 'circles')}</div>${orbits()}</section>
 <div class="shelf"><h2>Interactive lessons</h2><span>Choose a lesson for instructions and a sample activity.</span></div>
 <section class="lesson-grid">${lessons
   .slice(1)
   .map(
     (a) =>
       `<button class="lesson-tile" data-lesson="setup" data-key="${a.id}" ${tone(a)}><span class="illustration">${print(a.id)}</span><span class="tile-body"><span class="caption">${a.skill}</span><strong>${a.name}</strong><span>${a.intro}</span><span class="tile-end">${icon('clock-3', 15)} ${a.time} min ${arrow}</span></span></button>`,
   )
   .join('')}</section>`
  }
  function route() {
    const shelf = $('#gameshelf')
    if (shelf && $('.feature')) shelf.classList.add('secondary')
  }
  function deepLink() {
    const a = get(query.get('lesson'))
    if (a) setup(a)
  }
  function help() {
    popup(
      `<div class="inset"><h2>Start a session</h2><ol><li>Choose Circles for a reading group, a lesson for a guided activity or a game for a short challenge.</li><li>One person creates a room. Share the four-letter code with classmates. Everyone needs a laptop.</li><li>Open “Join a room” and enter the code, or use the invite link. Use a nickname.</li><li>Open Instructions in a lesson or How to play in a game whenever you need help.</li></ol>${btn('close', 'Got it', 'primary wide')}</div>`,
    )
  }
  function setup(a) {
    const circle = a.id === 'circles'
    popup(`<div class="inset lesson-start" ${tone(a)}><div class="overline">${icon(a.icon)} ${circle ? 'Academic reading' : 'Interactive prototype'} · ${a.time} min</div><h2>${a.name}</h2><p>${a.intro}</p>${steps(a)}
 <form id="new-lesson" data-id="${a.id}">${nameField()}
 ${
   circle
     ? `<label>Reading<select id="material-kind"><option value="sample">Sample · ${a.title}</option><option value="custom">Use my own text, TXT or PDF</option></select></label>
 <div id="my-text" hidden><label>Import text (optional)<input type="file" accept=".pdf,.txt" id="upload"></label><small>Selectable text only, up to the first 30 pages. Check the extract before sharing. Use material you have permission to share.</small><label>Reading title<input maxlength="150" name="title"></label><label>Text · up to 40,000 characters<textarea rows="6" name="source" placeholder="Paste text here. Start each paragraph on a new line."></textarea></label></div>`
     : `<div class="sample"><small>Practice material</small><b>${a.title}</b></div>`
 }
 ${hint('Try it alone or invite up to four classmates. Rooms are temporary. Download your work before leaving.')}
 <button class="primary wide">Create room ${arrow}</button></form></div>`)
  }
  let r, a, me, circle, privateNotes, tab, filter, slide, zoom, thread, latestFocus, order
  const reset = () => {
    r = null
    thread = null
    tab = 'read'
    filter = -1
    slide = 0
    zoom = 100
    latestFocus = 0
    order = 'recent'
  }
  reset()
  const getNote = (id) => r.notes.find((n) => n.id === id)
  const tint = (i) => (circle ? roles[i][2] : colours[i])
  const pin = (i) =>
    `<span class="tag" style="--tag:${tint(i)}">${circle ? icon(roles[i][1], 14) : ''}${a.tags[i]}</span>`
  const controls = (room) =>
    `${action('invite', icon('users', 16) + ' Room ' + room.code, 'outline')}${action('guide', icon('circle-help', 16) + ' Instructions', 'quiet')}${action('export', icon('download', 16) + ' Download', 'quiet')}`
  const group = () =>
    r.players
      .map(
        (p) =>
          `<div class="member"><span>${esc(p.name)}${p.uid === me.uid ? ' (you)' : ''} ${p.host ? '· Host' : ''}</span>${circle ? pin(p.role) : ''}<small>${!p.online ? 'Offline' : p.ready ? 'Ready' : 'Working'}</small></div>`,
      )
      .join('')
  function instructions() {
    popup(`<div class="inset lesson-start" ${tone(a)}><div class="overline">${icon(a.icon)} How to take part</div><h2>${a.name}</h2>${steps(a)}
 ${circle ? roles.map(([name, , color, prompt], k) => `<p>${pin(k)} ${prompt}</p>`).join('') : ''}
 <p>Use + to annotate a whole section. You can also select a short phrase in the reading. Open a note to see replies and links.</p>
 <p>Mark yourself ready when you finish each stage. The host moves everyone forward. A download includes the notes you can see.</p>
 ${btn('close', 'Back to the lesson', 'primary wide')}</div>`)
  }
  function invite() {
    popup(
      `<div class="inset"><h2>Room ${r.code}</h2><p>${circle && r.phase ? 'The reveal has closed this circle to new members.' : 'Share this code or invite link with your group. Anyone with the code can see shared material.'}</p>${!circle || !r.phase ? btn('link', icon('link', 16) + 'Copy invite link', 'primary') + ' ' + btn('copy', 'Copy code', 'outline') : ''}<div id="members">${group()}</div></div>`,
    )
  }
  function rolePicker() {
    popup(
      `<div class="inset"><h2>Choose your role</h2><p>Pick a free role before the reveal. Notes already written keep their original role.</p>${roles
        .map((role, i) => {
          const owner = r.players.find((q) => q.role === i)
          return action(
            'role',
            pin(i) + `<b>${esc(owner?.name || 'Available')}</b><span>${role[3]}</span>`,
            'rolepick',
            i,
            owner ? 'disabled' : '',
          )
        })
        .join('')}</div>`,
    )
  }
  function toolbar() {
    const list = phases(a.id),
      next = list[r.phase + 1]
    return `<div class="lesson-head"><h1>${a.name}</h1><div class="phase-list">${list.map((s, i) => `<span class="${i === r.phase ? 'current' : ''}">${i < r.phase ? '✓' : i + 1} ${s}</span>`).join('')}</div>
 <div class="nextphase">${next ? action('ready', (me.ready ? '✓ Ready' : 'I’m ready') + ' · ' + r.players.filter((q) => q.ready).length + '/' + r.players.length, me.ready ? 'is-ready' : 'outline') + (r.host ? action('advance', (privateNotes ? 'Reveal notes' : a.id === 'missing' && !r.phase ? 'Reveal lecture' : next) + arrow, 'primary') : '') : action('export', 'Save my copy ' + icon('download', 16), 'primary')}</div></div>
 <div class="worktabs"><div>${[
   ['read', a.id === 'slides' ? 'Slides' : a.id === 'data' ? 'Chart' : 'Reading', 'book-open'],
   ['map', a.view, 'network'],
   ['summary', 'Summary', 'notebook-pen'],
 ]
   .map(([id, name, ic]) => action('view', icon(ic, 16) + name, '', id, `aria-pressed="${tab === id}"`))
   .join('')}</div>
 ${
   circle
     ? `<div class="roleline">${roles
         .map((role, i) => {
           const q = r.players.find((p) => p.role === i)
           return action(
             'roleInfo',
             icon(role[1], 15) + ' ' + esc(q ? (q === me ? 'You' : q.name) : role[0]),
             q === me ? 'mine' : '',
             i,
             `style="--tag:${role[2]}" title="${role[0]}"`,
           )
         })
         .join('')}</div>`
     : action('invite', icon('users', 15) + ' ' + r.players.length + ' in room', 'quiet')
 }
 </div>`
  }
  function selector() {
    return `<label class="visually"><select id="layers" aria-label="Filter notes"><option value="-1">All notes (${r.notes.length})</option>${a.tags.map((s, i) => `<option value="${i}" ${filter === i ? 'selected' : ''}>${s} (${r.notes.filter((n) => n.tag === i).length})</option>`).join('')}</select></label>`
  }
  function marked(k, txt) {
    const spans = filtered().filter((n) => n.block === k && n.end)
    const points = [...new Set([0, txt.length, ...spans.flatMap((n) => [n.start, n.end])])].sort(
      (x, y) => x - y,
    )
    return points
      .slice(1)
      .map((end, i) => {
        const start = points[i],
          t = esc(txt.slice(start, end)),
          notes = spans.filter((n) => n.start <= start && n.end >= end)
        if (!notes.length) return t
        const n = notes.at(-1)
        return `<mark style="--tag:${tint(n.tag)}" data-mark="${n.id}" title="${esc(a.tags[n.tag])} · ${notes.length} note(s)">${t}</mark>`
      })
      .join('')
  }
  const filtered = () => r.notes.filter((n) => filter < 0 || n.tag === filter)
  function section(k) {
    const [label, txt] = r.blocks[k],
      ns = filtered().filter((n) => n.block === k)
    return `<section id="part-${k}" class="sourcepart"><div class="part-head"><b>${esc(label)}</b>${ns.map((n) => action('openNote', '#' + n.id, 'anchor', n.id, `style="--tag:${tint(n.tag)}" aria-label="Open note ${n.id}"`)).join('')}${action('pin', icon('plus', 17), 'pin', k, `aria-label="Annotate ${esc(label)}" title="Add a note to this section"`)}</div>
 ${txt === null ? `<div class="gap">${action('pin', '+ Rebuild this section', 'outline', k)}<small>Ask someone with the other half of the lecture.</small></div>` : `<p class="passage" data-part="${k}">${marked(k, txt)}</p>`}</section>`
  }
  function slideNav() {
    return `<div class="slide-nav">${action('page', icon('arrow-left', 16), 'outline', slide - 1, !slide ? 'disabled' : '')} Slide ${slide + 1} of 3 ${action('page', arrow, 'outline', slide + 1, slide === 2 ? 'disabled' : '')}</div>`
  }
  function chart() {
    return `<div class="chart-title">Students cycling to campus · % of respondents</div><div class="bars">${r.blocks
      .slice(0, 6)
      .map(([year, txt], i) => {
        const v = parseInt(txt)
        return action(
          'pin',
          `<b>${v}%</b><span style="height:${v * 5}px"></span>${year}${r.notes.some((n) => n.block === i) ? ' •' : ''}`,
          'bar-btn',
          i,
        )
      })
      .join(
        '',
      )}</div><small>Choose a bar to add a note. Each year represents 200 survey responses.</small>${section(6)}`
  }
  function doc() {
    return `<div class="doc" data-scroll="paper"><div class="paper-head"><div class="overline">${r.custom ? 'Class reading' : 'Practice material'} · ${a.skill}</div><h2>${esc(r.title)}</h2></div>
 ${a.id === 'slides' ? slideNav() + `<div class="slide-sheet">${section(slide)}${print('slides')}</div>` : a.id === 'data' ? chart() : r.blocks.map((_, i) => section(i)).join('')}
 </div>`
  }

  const diagram = (n) =>
    `<div class="diagram"><b>${esc(n.body)}</b><span>↓ ${esc(n.verb)}</span><b>${esc(n.extra)}</b></div>`
  function noteContent(n) {
    return n.verb
      ? diagram(n)
      : `<p>${esc(n.body)}</p>${n.extra ? `<p class="extra">${esc(n.extra)}</p>` : ''}`
  }
  function noteCard(n) {
    return `<article class="thread" id="annotation-${n.id}"><div class="byline">${pin(n.tag)}<b>${esc(n.author)}</b> #${n.id}</div>${action('source', icon('book-open', 14) + esc(n.quote ? '“' + n.quote.slice(0, 92) + (n.quote.length > 92 ? '…' : '') + '”' : r.blocks[n.block][0]), 'source-jump', n.id)}${noteContent(n)}
 ${n.link ? action('openNote', icon('link', 14) + 'Linked to #' + n.link, 'text-act', n.link) : ''}
 <div class="thread-end">${action('openNote', icon('message-circle', 15) + (privateNotes ? 'Review note' : n.replies.length ? n.replies.length + ' replies' : 'Reply'), 'text-act', n.id)}${n.uid === me.uid ? action('edit', 'Edit', 'text-act', n.id) : ''}</div></article>`
  }
  function feed() {
    const prompt = circle ? roles[me.role][3] : a.prompt
    const notes = filtered().slice().reverse()
    if (order === 'questions') notes.sort((a, b) => Number(challenge(b)) - Number(challenge(a)))
    return `<div class="feed" data-scroll="feed">
 <section class="assignment"><div class="byline">${circle ? pin(me.role) : '<b>' + a.skill + '</b>'}${privateNotes ? action('roles', 'Change role', 'text-act') : ''}</div>
 <p>${prompt}</p><small>${a.id === 'data' ? 'Select a bar or use + beside the method.' : a.id === 'missing' ? 'Use + on a gap to add what your partner tells you.' : 'Select words in one passage or use + beside a heading.'}</small></section>
 ${a.id === 'review' ? action('view', 'Vote on the Editorial board ' + arrow, 'text-act', 'map') : ''}
 <div class="layer-row">${selector()}${action('sort', order === 'questions' ? 'Latest first' : 'Questions first', 'text-act')}</div>
 ${notes.map(noteCard).join('') || `<div class="no-notes">${icon('notebook-pen', 24)}<b>${filter < 0 ? 'Your first note' : 'No notes in this layer'}</b><p>${filter < 0 ? 'Try starting with “' + (circle ? roles[me.role][6] : a.starter) + '”' : 'Choose All notes to see other layers.'}</p>${filter < 0 ? action('first', 'Add a note ' + icon('plus', 15), 'outline') : ''}</div>`}</div>`
  }
  function challenge(n) {
    return (
      (circle && n.tag === 0) ||
      n.replies.some((q) => ['Challenge', 'Question'].includes(q.reaction)) ||
      ['Question', 'Unclear'].includes(a.tags[n.tag])
    )
  }
  function canvasNode(i) {
    const ns = r.notes.filter((n) => n.tag === i)
    return `<section class="branch" style="--tag:${tint(i)}">${pin(i)}
 ${circle ? `<b>${esc(r.players.find((p) => p.role === i)?.name || 'Open role')}</b>` : ''}
 ${ns.map((n) => action('openNote', `<span>#${n.id}</span> ${esc(n.verb ? [n.body, n.verb, n.extra].join(' → ') : n.body)}${n.link ? ' ↗ #' + n.link : ''}`, 'snippet', n.id)).join('') || `<small>${circle ? roles[i][3] : 'No notes yet'}</small>`}
 </section>`
  }
  function map() {
    const common = `<div class="map-head"><h2>${a.view}</h2><span>${r.notes.length} notes · ${r.notes.filter(challenge).length} with questions or challenges</span>${circle ? `<div>${action('zoom', icon('zoom-out', 17), 'outline', -10, 'aria-label="Zoom out"')} ${zoom}% ${action('zoom', icon('zoom-in', 17), 'outline', 10, 'aria-label="Zoom in"')}</div>` : ''}</div>`
    let content = ''
    if (circle)
      content = `<div class="canvas" style="zoom:${zoom}%">
 ${canvasNode(1)}${canvasNode(0)}${canvasNode(2)}
 <div class="hub">${orbits()}<h3>${esc(r.title)}</h3>${action('view', 'Go to reading ' + arrow, '', 'read')}</div>
 ${canvasNode(3)}${canvasNode(4)}</div>`
    else if (['slides', 'missing'].includes(a.id))
      content = `<div class="column-map">${r.blocks
        .map(([label, value], k) => {
          const ns = r.notes.filter((n) => n.block === k)
          return `<section><h3>${esc(label)}</h3>${a.id === 'slides' ? `<progress value="${ns.length}" max="${Math.max(1, r.notes.length)}"></progress>${action('page', ns.length + ' pins · Open slide', 'text-act', k)}` : `<p>${esc(value || 'Fill the gap with a partner.')}</p>`}${ns.map(noteCard).join('') || action('pin', '+ Add a note', 'outline', k)}</section>`
        })
        .join('')}</div>`
    else {
      if (a.id === 'review')
        content += `<div class="vote"><b>Your decision</b>${verdicts.map((v) => action('vote', v + ' · ' + r.players.filter((p) => p.verdict === v).length, me.verdict === v ? 'primary' : 'outline', v)).join('')}</div>`
      if (a.id === 'atlas')
        content += `<div class="chains">${
          r.notes
            .filter((n) => n.link)
            .map(
              (n) =>
                `<div>${action('openNote', '#' + n.id + ' ' + esc(n.body.slice(0, 80)), 'outline', n.id)} ${icon('arrow-right')} ${action('openNote', '#' + n.link + ' ' + esc(getNote(n.link).body.slice(0, 80)), 'outline', n.link)}</div>`,
            )
            .join('') || 'Add a link in a note to connect two parts of the argument.'
        }</div>`
      content += `<div class="column-map">${a.tags.map((_, i) => canvasNode(i)).join('')}</div>`
    }
    return `<div class="map-page" data-scroll="map">${common}${content}</div>`
  }
  function teach() {
    const ns = r.notes.filter((n) => n.uid !== me.uid)
    popup(`<div class="inset"><h2>Explain a peer’s idea</h2><p>Explain what you learnt from someone else. Add your own example. Ask them to check your explanation.</p>
 <form id="teach"><label>Whose idea?<select name="peerNote">${ns.map((n) => `<option value="${n.id}" ${me.teach?.id === n.id ? 'selected' : ''}>#${n.id} · ${esc(n.author + ' · ' + n.body.slice(0, 65))}</option>`).join('')}</select></label><label>My explanation for the group<textarea name="body" rows="4" maxlength="500" required placeholder="I understood … For example, …">${esc(me.teach?.body)}</textarea></label><button class="primary">Share explanation</button></form></div>`)
  }
  function summary() {
    const locked = r.phase < (circle ? 4 : 2)
    return `<div class="summary-sheet" data-scroll="summary"><h2>Group summary</h2><p>${locked ? 'Writing opens when the host reaches ' + (circle ? 'Synthesise' : 'Summarise') + '.' : 'Share the writing. Changes are visible to everyone in your group.'}</p>
 ${circle && r.phase === 5 ? `<section class="reflect"><h3>My private reflection</h3><p>${esc(r.reflection || 'Which idea changed your understanding, and why?')}</p>${action('reflect', r.reflection ? 'Edit reflection' : 'Reflect privately', 'outline')}</section>` : ''}
 ${
   !locked
     ? `<section class="teachback"><h3>Explain a peer’s idea ${r.notes.some((n) => n.uid !== me.uid) ? action('teach', me.teach ? 'Edit mine' : 'My turn', 'outline') : ''}</h3><p>${r.notes.some((n) => n.uid !== me.uid) ? 'Each person explains a classmate’s note in their own words.' : 'Invite a peer to add a note so you can explain their idea.'}</p>${r.players
         .filter((q) => q.teach)
         .map(
           (q) =>
             `<p><b>${esc(q.name)}</b> ${action('openNote', 'Note #' + q.teach.id, 'text-act', q.teach.id)} · ${esc(q.teach.body)}</p>`,
         )
         .join('')}</section>`
     : ''
 }
 ${a.output.map((label, i) => `<section><h3>${label} ${locked ? '' : action('compose', r.summary[i] ? 'Edit' : 'Add', 'outline', i)}</h3>${r.summary[i] ? `<p>${esc(r.summary[i].body)}</p><small>${esc(r.summary[i].author)}</small>` : ''}</section>`).join('')}
 ${
   circle
     ? `<h3>Language bank</h3>${
         r.notes
           .filter((n) => n.tag === 2)
           .map(noteCard)
           .join('') || hint('Notes from the Highlighter appear here.')
       }`
     : ''
 }
 </div>`
  }
  function draw() {
    const old = Object.fromEntries(
      [...main.querySelectorAll('[data-scroll]')].map((x) => [
        x.dataset.scroll,
        [x.scrollTop, x.scrollLeft],
      ]),
    )
    const guide = circle ? phaseGuide[r.phase] : a.steps[r.phase]
    main.innerHTML = `<div class="studio" ${tone(a)}>${toolbar()}
 <div class="direction" role="status">${icon(privateNotes ? 'eye-off' : 'lightbulb', 16)} ${guide} ${!r.host && r.phase + 1 < phases(a.id).length ? '<small>Host advances</small>' : ''}</div>
 ${tab === 'map' ? map() : `<div class="reading-space">${tab === 'read' ? doc() : summary()}${feed()}</div>`}</div>`
    for (const x of main.querySelectorAll('[data-scroll]'))
      if (old[x.dataset.scroll]) [x.scrollTop, x.scrollLeft] = old[x.dataset.scroll]
    if ($('#members')) $('#members').innerHTML = group()
    if ($('#replies') && getNote(thread)) $('#replies').innerHTML = replies(getNote(thread))
  }
  function render(room, first) {
    const changed = !first && r.phase !== room.phase
    r = room
    a = get(r.lesson)
    circle = a.id === 'circles'
    privateNotes = circle && !r.phase
    me = r.players[r.me]
    if (first) {
      dialog.close()
      document.body.className = 'inroom lessonroom'
      window.scrollTo(0, 0)
      latestFocus = r.focus?.serial || 0
      if (r.phase >= (circle ? 4 : 2)) tab = 'summary'
    }
    if (changed) {
      if ($('#annotate') && circle && r.phase === 1) {
        $('#annotate button').textContent = 'Share note with group'
        $('#annotate').insertAdjacentHTML(
          'afterbegin',
          '<b>The group has revealed its notes. Saving now shares this draft with everyone.</b>',
        )
      }
      tab = r.phase >= (circle ? 4 : 2) ? 'summary' : circle && r.phase === 1 ? 'map' : 'read'
      filter = -1
      notify('Your group moved to ' + phases(a.id)[r.phase] + '.')
    }
    const presented = r.focus && r.focus.serial !== latestFocus
    if (presented) {
      latestFocus = r.focus.serial
      tab = 'read'
      filter = -1
      slide = getNote(r.focus.id).block
    }
    draw()
    if (presented) {
      jump(getNote(r.focus.id))
      notify(r.focus.by + ' is presenting note #' + r.focus.id + '.')
    }
    if (first && !r.host && !sessionStorage.getItem('seen-' + r.token)) {
      sessionStorage.setItem('seen-' + r.token, 'yes')
      instructions()
    }
  }
  function jump(n) {
    const anchor = $('#part-' + n.block) || $('.bars')
    anchor?.scrollIntoView({ block: 'center' })
    const note = $('#annotation-' + n.id)
    note?.scrollIntoView({ block: 'nearest' })
    for (const el of [anchor, note]) if (el) el.classList.add('spotlight')
  }

  let selection
  document.addEventListener('selectionchange', () => {
    const s = getSelection()
    if (!r || dialog.open || !s?.rangeCount) return
    const range = s.getRangeAt(0)
    const passage = range.startContainer.parentElement?.closest('.passage')
    if (!passage || !passage.contains(range.endContainer) || !s.toString().trim()) {
      $('#selection-action')?.remove()
      selection = null
      return
    }
    const prefix = range.cloneRange()
    prefix.selectNodeContents(passage)
    prefix.setEnd(range.startContainer, range.startOffset)
    const start = prefix.toString().length,
      end = start + range.toString().length
    selection = { block: +passage.dataset.part, start, end }
    const rect = range.getBoundingClientRect()
    $('#selection-action')?.remove()
    main.insertAdjacentHTML(
      'beforeend',
      action(
        'selection',
        icon('highlighter', 15) + ' Add note',
        'primary',
        '',
        `id="selection-action" style="left:${Math.min(innerWidth - 155, rect.left)}px;top:${Math.max(5, rect.top - 48)}px"`,
      ),
    )
  })
  document.addEventListener('mousedown', (e) => {
    if (e.target.closest('#selection-action')) e.preventDefault()
  })
  function editor(block, start = 0, end = 0, n) {
    const text = r.blocks[block][1]
    const tag = n?.tag ?? me.role,
      role = roles[tag],
      visual = circle && tag === 4
    const quote = text?.slice(start, end) || text || 'Reconstruct this section with your partner.'
    const others = r.notes.filter((x) => x !== n)
    popup(`<div class="inset editor"><div class="overline">${esc(r.blocks[block][0])}</div><h2>${n ? 'Edit' : 'Add'} a note</h2>
 <blockquote>${esc(quote)}</blockquote><form id="annotate" data-id="${n?.id || 0}" data-block="${block}" data-start="${start}" data-end="${end}">
 ${circle ? `<div>${pin(tag)}<input type="hidden" name="tag" value="${tag}"> ${role[3]}</div>` : `<label>Note type<select name="tag">${a.tags.map((s, i) => `<option value="${i}" ${n?.tag === i ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`}
 <label>${circle ? role[4] : a.prompt}<textarea autofocus required name="body" rows="3" maxlength="750" placeholder="${circle ? role[6] : a.starter}">${esc(n?.body)}</textarea></label>
 ${visual ? `<label>↓ Relationship<input required name="verb" maxlength="50" placeholder="can lead to" value="${esc(n?.verb)}"></label>` : ''}
 ${circle ? `<label>${role[5]}${visual ? '' : ' (optional)'}<textarea name="extra" rows="2" maxlength="450" ${visual ? 'required' : ''}>${esc(n?.extra)}</textarea></label>` : ''}
 ${others.length ? `<label>Link to another note (optional)<select name="link"><option value="0">No link</option>${others.map((x) => `<option value="${x.id}" ${n?.link === x.id ? 'selected' : ''}>#${x.id} · ${esc(x.author + ' · ' + x.body.slice(0, 60))}</option>`).join('')}</select></label>` : ''}
 <button class="primary">${privateNotes ? 'Save private note' : n ? 'Save changes' : 'Share note'} ${arrow}</button></form>
 ${n && !n.replies.length && !r.notes.some((q) => q.link === n.id) && !r.players.some((p) => p.teach?.id === n.id) ? action('discard', 'Delete note', 'quiet', n.id) : ''}</div>`)
  }
  const replies = (n) =>
    n.replies
      .map(
        (q) =>
          `<div class="response"><b>${esc(q.author)} · ${q.reaction}</b><p>${esc(q.body)}</p></div>`,
      )
      .join('')
  function openNote(n) {
    thread = n.id
    popup(`<div class="inset detail"><div class="byline">${pin(n.tag)} ${esc(n.author)} · #${n.id}</div>
 <blockquote>${esc(n.quote || r.blocks[n.block][0])}</blockquote>${noteContent(n)}
 <div class="thread-end">${action('source', 'View source', 'outline', n.id)}${n.uid === me.uid ? action('edit', 'Edit', 'outline', n.id) : ''}
 ${!privateNotes && (r.host || n.uid === me.uid || (circle && me.role === 0)) ? action('present', icon('focus', 16) + 'Present to group', 'primary', n.id) : ''}</div>
 ${r.notes
   .filter((x) => x.id === n.link || x.link === n.id)
   .map((x) =>
     action(
       'openNote',
       icon('link', 15) + '#' + x.id + ' ' + esc(x.body.slice(0, 60)),
       'text-act',
       x.id,
     ),
   )
   .join('')}
 <div id="replies">${replies(n)}</div>
 ${privateNotes ? hint('Only you can see this note until the reveal.') : `<form id="reply" data-id="${n.id}"><label>Response<select name="reaction">${reactions.map((s) => '<option>' + s + '</option>').join('')}</select></label><label>Explain your response<textarea required maxlength="400" name="body" rows="2" placeholder="I read this differently because…"></textarea></label><button class="primary">Send reply</button></form>`}</div>`)
  }
  function compose(i, reflection = false) {
    const s = r.summary[i]
    popup(`<div class="inset"><h2>${reflection ? 'Private reflection' : a.output[i]}</h2>
 <p>${reflection ? 'What changed your understanding? Which question do you still have?' : 'Use your group’s notes as evidence. This section belongs to everyone.'}</p>
 <form id="${reflection ? 'reflection' : 'summary'}" data-index="${i}" data-version="${s?.version || 0}"><label>${reflection ? 'Only visible to you' : 'Group response'}<textarea name="body" rows="6" maxlength="1200" autofocus required>${esc(reflection ? r.reflection : s?.body)}</textarea></label><button class="primary">Save ${reflection ? 'reflection' : 'section'}</button></form></div>`)
  }
  function download() {
    const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(r.title)}</title><style>body{max-width:760px;margin:4em auto;padding:0 24px;font:17px/1.6 system-ui;color:#183033;overflow-wrap:anywhere}h1,h2{font-family:Georgia,serif}h2{border-bottom:1px solid #ccd2d2}section{margin:20px 0 30px}article{padding:14px 20px;background:#f2f6f6;margin:12px 0;border-left:3px solid teal}blockquote{color:#475c60;margin:12px 0}p{white-space:pre-line}.diagram b,.diagram span{display:block;color:#17554f}a{color:teal}</style>
 <body>MultiLearning · ${a.name} · ${phases(a.id)[r.phase]}<h1>${esc(r.title)}</h1><p>${r.custom ? 'Class reading' : 'Fictional practice material'}</p>
 <h2>Group summary</h2>${a.output.map((label, i) => (r.summary[i] ? `<b>${label}</b><p>${esc(r.summary[i].body)}</p>` : '')).join('')}
 ${a.id === 'review' ? verdicts.map((v) => v + ' (' + r.players.filter((p) => p.verdict === v).length + ')').join(' · ') : ''}
 ${r.players
   .filter((q) => q.teach)
   .map(
     (q) =>
       `<p><b>${esc(q.name)} on <a href="#n${q.teach.id}">note #${q.teach.id}</a></b> · ${esc(q.teach.body)}</p>`,
   )
   .join('')}
 <h2>Reading and notes</h2>${r.blocks
   .map(
     ([heading, txt], i) => `<section><h3>${esc(heading)}</h3><p>${esc(txt || 'Missing section')}</p>
 ${r.notes
   .filter((n) => n.block === i)
   .map(
     (n) =>
       `<article id="n${n.id}"><b>#${n.id} · ${a.tags[n.tag]} · ${esc(n.author)}</b><blockquote>${esc(n.quote)}</blockquote>${noteContent(n)}${n.link ? `<a href="#n${n.link}">Linked note #${n.link}</a>` : ''}${replies(n)}</article>`,
   )
   .join('')}</section>`,
   )
   .join('')}
 ${r.reflection ? `<h2>My private reflection</h2><p>${esc(r.reflection)}</p>` : ''}</body></html>`
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([page], { type: 'text/html;charset=utf-8' }))
    link.download = a.name + '-' + r.code + '.html'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
  }
  function advance() {
    const next = phases(a.id)[r.phase + 1]
    popup(
      `<div class="inset"><h2>Move to ${next}?</h2><p>${privateNotes ? 'This shares everyone’s saved notes and closes the room to new members. Make sure everyone has joined.' : a.id === 'missing' && !r.phase ? 'This shows everyone the full lecture.' : 'The whole group will move to the next stage.'}</p><div id="members">${group()}</div>${action('phase', 'Continue to ' + next, 'primary wide', r.seq)}${btn('close', 'Stay here', 'quiet wide')}</div>`,
    )
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lesson]'),
      mark = e.target.closest('mark[data-mark]')
    if (!b) {
      if (mark && getSelection().isCollapsed && getNote(+mark.dataset.mark))
        openNote(getNote(+mark.dataset.mark))
      return
    }
    const { lesson, key } = b.dataset,
      k = +key
    if (lesson === 'setup') return setup(get(key))
    if (!r) return
    const n = getNote(k)
    if (['edit', 'present', 'source', 'openNote'].includes(lesson) && !n)
      return notify('This note is no longer available.')
    switch (lesson) {
      case 'export':
        return download()
      case 'invite':
        return invite()
      case 'guide':
        return instructions()
      case 'roles':
        return rolePicker()
      case 'roleInfo':
        if (privateNotes) return rolePicker()
        filter = filter === k ? -1 : k
        tab = 'read'
        break
      case 'role':
        return write({ type: 'role', role: k })
      case 'ready':
        return write({ type: 'ready' })
      case 'advance':
        return advance()
      case 'phase':
        return write({ type: 'phase', seq: k })
      case 'vote':
        return write({ type: 'verdict', value: key })
      case 'view':
        tab = key
        break
      case 'page':
        slide = k
        tab = 'read'
        break
      case 'zoom':
        zoom = Math.max(70, Math.min(160, zoom + k))
        break
      case 'sort':
        order = order === 'questions' ? 'recent' : 'questions'
        break
      case 'selection':
        if (selection) return editor(selection.block, selection.start, selection.end)
        return
      case 'pin':
        return editor(k)
      case 'first':
        return editor(
          a.id === 'slides'
            ? slide
            : a.id === 'missing'
              ? Math.max(
                  0,
                  r.blocks.findIndex((x) => x[1] === null),
                )
              : 0,
        )
      case 'edit':
        return editor(n.block, n.start, n.end, n)
      case 'discard':
        return popup(
          `<div class="inset"><h2>Delete this note?</h2><p>This removes your note from the reading and canvas.</p>${action('delete', 'Delete note', 'primary', k)} ${btn('close', 'Cancel', 'outline')}</div>`,
        )
      case 'delete':
        return write({ type: 'discard', id: k })
      case 'openNote':
        return openNote(n)
      case 'source':
        dialog.close()
        filter = -1
        tab = 'read'
        slide = n.block
        draw()
        return jump(n)
      case 'present':
        return write({ type: 'focus', id: n.id })
      case 'teach':
        return teach()
      case 'compose':
        return compose(k)
      case 'reflect':
        return compose(0, true)
      default:
        return
    }
    draw()
    if (lesson === 'page') $('.doc').scrollTop = 0
  })
  document.addEventListener('change', async (e) => {
    const el = e.target
    if (el.id === 'layers') {
      filter = +el.value
      draw()
    }
    if (el.id === 'material-kind') {
      $('#my-text').hidden = el.value === 'sample'
      for (const field of $('#my-text').querySelectorAll('textarea,input[name]'))
        field.required = !$('#my-text').hidden
    }
    if (el.id === 'upload' && el.files[0]) {
      const f = el.files[0],
        form = el.form
      form.querySelector('button').disabled = true
      try {
        form.elements.source.value = await readFile(f)
        form.elements.title.value = f.name.replace(/\.[^.]+$/, '').slice(0, 150)
        notify('Review the extracted text before creating the room.')
      } catch {
        notify('Unable to read this file. Use selectable PDF text under 12 MB or paste the passage.')
      } finally {
        form.querySelector('button').disabled = false
      }
    }
  })
  document.addEventListener('submit', (e) => {
    const form = e.target,
      d = form.dataset,
      v = Object.fromEntries(new FormData(form)),
      type = form.id
    if (type === 'new-lesson') {
      const custom = $('#material-kind')?.value === 'custom'
      if (custom && (!v.source.trim() || v.source.length > 40000 || !v.title.trim()))
        return notify('Check the title and choose an extract up to 40,000 characters.')
      return write({
        type: 'create',
        lesson: d.id,
        name: v.name,
        ...(custom ? { source: v.source, title: v.title } : {}),
      })
    }
    if (!r) return
    if (type === 'annotate')
      write({
        type,
        private: privateNotes,
        id: +d.id,
        block: +d.block,
        start: +d.start,
        end: +d.end,
        body: v.body,
        extra: v.extra,
        verb: v.verb,
        tag: +v.tag,
        link: +v.link || 0,
      })
    if (type === 'teach') write({ type, id: +v.peerNote, body: v.body })
    if (type === 'reply') write({ type, id: +d.id, ...v })
    if (type === 'summary' || type === 'reflection')
      write({ type, index: +d.index, version: +d.version, body: v.body })
  })
  function saved(type) {
    if (type === 'ready' || type === 'verdict') return
    if (type === 'annotate') {
      filter = -1
      if ($('.feed')) $('.feed').scrollTop = 0
    }
    dialog.close()
    const message = {
      teach: 'Explanation shared',
      role: 'Role changed',
      reply: 'Reply shared',
      annotate: privateNotes ? 'Private note saved' : 'Note shared',
      discard: 'Note deleted',
      summary: 'Group summary updated',
      reflection: 'Private reflection saved',
    }[type]
    if (message) notify(message)
  }
  return { controls, collection, route, navigation, deepLink, help, reset, render, saved }
}
