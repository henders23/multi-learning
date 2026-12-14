import {
  continueReading,
  practice,
  seat,
  listen,
  report,
  invitation,
  name,
  joinCode,
} from './practice.js'

const game = location.pathname.split('/')[1]
const code = location.hash.slice(1).toUpperCase()
const invited = invitation(code)
export const sessionKey = (practice ? 'seat' + seat + ':' : '') + game + '-session'
export const socketPath = '/play?app=' + game + '&practice=' + practice
export function enter(send, saved) {
  if (saved && (!code || saved.code === code)) send({ t: 'rejoin', ...saved })
  else if (practice)
    send(seat === 0 ? { t: 'create', subject: 'law', name } : { t: 'join', code: joinCode, name })
  else if (invited) send({ t: 'join', code, name: invited })
}
export function writingReport(s) {
  if (!practice) return
  const order = ['choosing', 'writing', 'guessing']
  const upgrade = game === 'upgrade'
  if (upgrade) order.splice(1, 2, 'revising', 'voting')
  const step = order.indexOf(s.phase)
  const steps = upgrade ? ['Choose', 'Revise', 'Vote'] : ['Choose', 'Write', 'Guess']
  const me = s.players.find((p) => p.id === s.you?.id)
  const waiting = [s.you?.isChooser, !me?.submitted, !me?.locked][step]
  report({
    game,
    code: s.code,
    players: s.players.length,
    online: s.players.every((p) => p.connected),
    stage: s.phase === 'reveal' ? 'end' : s.phase,
    round: s.round,
    openEnded: true,
    length: s.round + 1,
    step,
    steps,
    title: steps[step],
    waiting,
    submitted: step > 0 && !waiting,
  })
}
export function writingControls(state, send) {
  listen((cmd) => {
    const s = state()
    if (!s) return
    if (cmd === 'leave') return send({ t: 'leave' })
    if (cmd === 'advance' && s.you?.isHost) return send({ t: s.phase === 'lobby' ? 'start' : 'next' })
    if (cmd !== 'fill') return
    if (s.phase === 'choosing' && s.you?.isChooser)
      return send({ t: 'choose', conceptId: s.concepts.find((c) => c.playable !== false).id })
    if (s.phase === 'writing' || s.phase === 'revising') {
      const source = s.concept.sources[seat % 2]
      const lead = [
        'A key point about',
        'An important limit on',
        'The legal argument about',
        'One issue in understanding',
        'A practical application of',
        'A useful distinction in',
      ][seat]
      const text =
        lead +
        ' ' +
        s.concept.title +
        ' can be seen in ' +
        source.name +
        '. ' +
        source.text +
        ' This helps explain why the facts of each case matter when applying a general rule.'
      if (s.phase === 'revising') send({ t: 'goal', goal: 'evidence' })
      return send({
        t: 'submit',
        text: text
          .split(/\s+/)
          .slice(0, game === 'upgrade' ? 105 : 68)
          .join(' '),
      })
    }
    const options = s.lineup.filter((e) => !e.mine)
    if (s.phase === 'guessing') {
      const others = s.players.filter((p) => p.id !== s.you.id)
      options.forEach((e, i) => send({ t: 'tag', entryId: e.id, value: others[i]?.id || 'published' }))
    }
    if (s.phase === 'voting') {
      send({ t: 'vote', place: 'first', entryId: options[seat % options.length].id })
      if (options.length > 1)
        send({ t: 'vote', place: 'second', entryId: options[(seat + 1) % options.length].id })
    }
    send({ t: 'lock' })
  })
}

export function offerDraft(s) {
  const mine = s.lineup.find((entry) => entry.mine)
  if (!mine || practice) return
  const button = document.createElement('button')
  button.className = 'ink'
  button.textContent = 'Review my writing in Analytica ↗'
  button.onclick = () =>
    continueReading(
      s.concept.title,
      mine.text,
      'Which words make this claim precise? Suggest one change and explain why.',
    )
  document.querySelector('main ol:last-of-type')?.after(button)
}
