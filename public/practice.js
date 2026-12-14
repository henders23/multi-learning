import { phases, lessons } from './lessons.js'
const args = new URLSearchParams(location.search)
export const seat =
  parent !== window && /^[0-5]$/.test(args.get('seat')) ? Number(args.get('seat')) : null
export const practice = seat === null ? '' : args.get('practice') || ''
export const name = args.get('name')
export const joinCode = args.get('join')
export function invitation(code) {
  if (practice) return
  const saved = JSON.parse(sessionStorage.getItem('invitation') || 'null')
  sessionStorage.removeItem('invitation')
  if (saved && saved.code === code) return saved.name
}
function report(data) {
  if (practice) parent.postMessage({ seat, ...data }, location.origin)
}
export function listen(callback) {
  if (practice)
    addEventListener('message', (e) => {
      if (e.origin === location.origin && e.source === parent) callback(e.data?.cmd)
    })
}
export function lessonReport(r) {
  const steps = phases(r.lesson)
  report({
    code: r.code,
    game: r.lesson,
    players: r.players.length,
    online: r.players.every((q) => q.online),
    stage: 'lesson',
    steps,
    step: r.phase,
    submitted: r.players[r.me].ready,
    waiting: !r.players[r.me].ready,
  })
}
const samples = {
  circles: [
    'Could prior study habits explain the difference in marks?',
    'The study compares existing groups, so other factors may matter.',
    '“On average” describes the group. Individual results may vary.',
    'I use my notes to find sections worth replaying.',
    'Taking better notes',
  ],
  slides: [
    'Which surface absorbs more heat?',
    'Would shade change this pattern?',
    'What happens at night?',
  ],
  data: ['How were the participants selected?', 'The survey location may affect the results.'],
  atlas: ['Which piece of evidence supports this argument?', 'Does the claim apply to other groups?'],
  missing: ['Which point connects this section to the next one?', 'Can we put the key ideas in order?'],
  review: ['Would a larger sample change the result?', 'What else might explain the findings?'],
}
export function lessonCommand(r, cmd, write) {
  if (cmd === 'advance' && r.host && r.phase + 1 < phases(r.lesson).length) write({ type: 'phase' })
  const p = r.players[r.me]
  if (cmd !== 'fill' || p.ready) return
  const peer = r.notes.find((n) => n.uid !== p.uid)
  const circle = r.lesson === 'circles'
  if (!r.phase && !r.notes.some((n) => n.uid === p.uid)) {
    const options = r.blocks.map((b, i) => (b[1] ? i : null)).filter((i) => i !== null)
    const block = options[p.role % options.length]
    const messages = samples[r.lesson]
    write({
      type: 'annotate',
      private: circle,
      tag: p.role % lessons.find((a) => a.id === r.lesson).tags.length,
      block,
      start: 0,
      end: 0,
      body: messages[p.role % messages.length],
      extra: circle && p.role === 4 ? 'Finding key passages' : '',
      verb: 'helps with',
    })
  } else if (circle && r.phase === 5) {
    if (!r.reflection)
      write({
        type: 'reflection',
        body: 'I will check other possible explanations before accepting a claim.',
      })
  } else if (r.phase >= (circle ? 4 : 2)) {
    if (peer && !p.teach)
      write({
        type: 'teach',
        id: peer.id,
        body: 'My classmate draws attention to this point: ' + peer.body.slice(0, 350),
      })
    if (!r.summary[p.role] && p.role < lessons.find((a) => a.id === r.lesson).output.length)
      write({
        type: 'summary',
        index: p.role,
        version: 0,
        body: 'Our group discussed this question: ' + samples[r.lesson][0],
      })
  } else if (peer && r.phase) {
    if (r.lesson === 'review') write({ type: 'verdict', value: 'Revise' })
    write({
      type: 'reply',
      id: peer.id,
      reaction: 'Question',
      body: 'What evidence from this passage could help us decide?',
    })
  }
  write({ type: 'ready' })
}
const stages = ['think', 'discuss', 'reveal']
const labels = ['Think alone', 'Discuss', 'Reveal']
export function workspaceReport(s) {
  const step = stages.indexOf(s.phase)
  const done = s.threads.some((t) =>
    t.comments.some((c) => c.mine && (step === 0 || t.comments.indexOf(c) > 0)),
  )
  report({
    game: 'analytica',
    code: s.code,
    players: s.present + 1,
    online: true,
    stage: 'lesson',
    step,
    steps: labels,
    waiting: !!seat && step < 2 && !done,
    submitted: !!seat && done,
  })
}
export function workspaceCommand(s, cmd, net) {
  if (!s) return
  if (!seat && cmd === 'advance' && s.phase !== 'reveal')
    net.send({ t: 'phase', phase: stages[stages.indexOf(s.phase) + 1] })
  if (!seat || cmd !== 'fill' || s.phase === 'reveal') return
  const other = s.threads.find((t) => !t.comments[0].mine)
  if (s.phase === 'discuss' && (other || s.threads[0]))
    net.send({
      t: 'reply',
      threadId: (other || s.threads[0]).id,
      text: 'How does this limit who can make a claim?',
    })
  else {
    const p = (seat - 1) % s.activity.paragraphs.length
    const quote = ['duty of care', 'practical world', 'my neighbour'][p]
    const start = Math.max(0, s.activity.paragraphs[p].indexOf(quote))
    net.send({
      t: 'thread',
      p,
      start,
      end: start + quote.length,
      text: [
        'Who does this duty protect?',
        'Why does the law need a limit?',
        'Is the writer using this term in a legal sense?',
      ][p],
    })
  }
}
export { report }

// Send a draft to a new tab for review. The room and private records stay here.
export function continueReading(title, text, focus) {
  const next = window.open('about:blank', '_blank')
  if (!next) return alert('Allow this site to open a new tab to review your text.')
  next.opener = null
  next.sessionStorage.removeItem('session')
  next.sessionStorage.setItem('reading-draft', JSON.stringify({ title, text, focus }))
  next.location.replace('/analytica/tutor?draft')
}
