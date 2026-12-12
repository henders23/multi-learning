// Draw only from the public round data sent to this player.
const stat = (a, b) => `<div class="metric"><strong>${a}</strong><span>${b}</span></div>`
const metrics = (...a) => '<div class="metrics">' + a.join('') + '</div>'
function lake(b) {
  const dots = Array.from({ length: 20 }, (_, k) => {
    const x = 20 + (k % 7) * 45 + (k % 2) * 9,
      y = 21 + Math.floor(k / 7) * 22 + (k % 3) * 3
    return `<g opacity="${k * 5 < b.stock ? 1 : 0.12}" transform="translate(${x} ${y}) scale(${k % 2 ? -1 : 1} 1)"><path d="M-7 0L-13 -5V5Z" fill="#ff936f"/><ellipse rx="9" ry="5" fill="#ffdf73"/><circle cx="4" r="1" fill="#202032"/></g>`
  }).join('')
  return (
    `<div class="water"><svg viewBox="0 0 325 90" stroke="#202032" stroke-width="1.4" aria-hidden="true">${dots}</svg></div>` +
    metrics(
      stat(b.stock + '/100', 'Fish in lake'),
      stat(b.rate + '%', 'Growth'),
      stat(b.limit ?? '–', 'Promise'),
    ) +
    (b.seasons.length
      ? '<div class="seasons">' +
        b.seasons
          .map(
            (x, k) =>
              '<div><span>Season ' +
              (k + 1) +
              '</span><progress value="' +
              x.stock +
              '" max="100"></progress><b>' +
              x.stock +
              '</b></div>',
          )
          .join('') +
        '</div>'
      : '')
  )
}
function plot(b) {
  const limit = Math.max(10, ...b.points.map((p) => p.y))
  const x = (n) => 25 + 20 * n,
    y = (n) => 119 - (n * 90) / limit
  const points = b.points
    .map(
      (p) =>
        `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="5.5" fill="#ffcc4e" stroke="#202032" stroke-width="2"><title>${p.x} → ${p.y}</title></circle>`,
    )
    .join('')
  return (
    `<div class="machine"><span>Input</span><b>→</b><strong>?</strong><b>→</b><span>Output</span></div>` +
    (points
      ? `<svg class="plot" viewBox="0 0 296 157" aria-label="Test inputs and outputs">${[0, 3, 6, 9, 12].map((n) => `<path d="M${x(n)} 20V135" stroke="#dad9e2"/><text x="${x(n)}" y="150" text-anchor="middle">${n}</text>`).join('')}<path d="M25 14V136M20 119H281" stroke="#242239" fill="none"/><text x="2" y="117">0</text><text x="2" y="17">${limit}</text>${points}</svg>`
      : '')
  )
}
const guide = {
  smuggle: [
    'Source desk',
    'Check the numbers, the people and the time period. Even a small change can add meaning.',
  ],
  overclaim: ['Evidence lab', '“Linked to” describes a connection. “Caused” needs stronger evidence.'],
  seminar: [
    'Discussion table',
    'Leave a pause for other speakers. Use a name when you respond to an idea.',
  ],
  sabotage: [
    'Argument chain',
    'Read the full chain. Would the conclusion still follow if you removed a link?',
  ],
  lexicon: [
    'Word studio',
    'A good definition names the group a word belongs to and what makes it different.',
  ],
  box: ['Test bench', 'Choose inputs that give different answers under two possible rules.'],
  auction: [
    'Auction house',
    'Strong evidence relates to your claim. An expensive source can still be weak.',
  ],
  commons: ['Lake watch', 'The team needs at least 80 fish left after season five.'],
  bias: [
    'Decision lab',
    'A prediction is a guess about the group. Your own view is never right or wrong.',
  ],
  diagnosis: [
    'Case file',
    'Explain which clue supports your answer and which alternative it makes less likely.',
  ],
}
export function board(r) {
  const b = r.screen.board,
    [title, tip] = guide[r.game]
  let content = ''
  switch (r.game) {
    case 'commons':
      content = lake(b)
      break
    case 'box':
      content = plot(b)
      break
    case 'sabotage':
      content =
        '<div class="links">' +
        r.players
          .map(
            (_, k) =>
              '<b class="' +
              (k === b.weak ? 'weak' : k < b.count ? 'built' : '') +
              '">' +
              (k + 1) +
              '</b>',
          )
          .join('<span></span>') +
        '</div>'
      break
    case 'auction':
      content =
        metrics(
          stat(b.credits + '/10', 'Credits'),
          stat(b.owned, 'Sources'),
          stat(b.boost ? '+2' : 'Used', 'Boost'),
        ) +
        '<div class="chips">' +
        Array.from(
          { length: 10 },
          (_, i) => '<i class="' + (i < b.credits ? 'coin' : '') + '"></i>',
        ).join('') +
        '</div>'
      break
    case 'bias':
      if (b.yes)
        content = metrics(
          ...b.yes.map((v, k) =>
            stat(v + '/' + r.players.length, k ? 'Yes after discussion' : 'Yes at first'),
          ),
        )
      break
    case 'diagnosis':
      content = metrics(stat(b.clues, 'Private clues'), stat(b.files + '/3', 'Files opened'))
      break
    case 'lexicon':
      content =
        '<div class="word">' +
        r.screen.steps
          .map((v, k) => '<span class="' + (k === r.screen.step ? 'now' : '') + '">' + v + '</span>')
          .join('→') +
        '</div>'
      break
  }
  return (
    '<div class="board-title"><b>' + title + '</b></div>' + content + '<p class="tip">' + tip + '</p>'
  )
}
export function updateBoard(r) {
  const out = document.querySelector('#forecast')
  if (!out) return
  const b = r.screen.board
  const num = document.querySelector('#answer input[type=number]')
  if (!num || num.value === '' || !num.validity.valid) {
    out.textContent = ''
    return
  }
  const n = +num.value
  if (r.game === 'commons') {
    const stock = Math.min(
      100,
      Math.round(Math.max(0, b.stock - n * r.players.length) * (1 + b.rate / 100)),
    )
    out.textContent = 'If everyone takes ' + n + ', the lake will have ' + stock + ' fish after growth.'
  }
  if (r.game === 'auction')
    out.textContent = 'If you win, you will have ' + (b.credits - n) + ' credits left.'
}
