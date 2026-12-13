// Draw only from the public round data sent to this player.
const stat = (a, b) => `<div class="metric"><strong>${a}</strong><span>${b}</span></div>`
const metrics = (...a) => '<div class="metrics">' + a.join('') + '</div>'
function lake(b) {
  const level = b.stock
  return (
    `<div class="water" aria-label="Lake population ${level} out of 100"><div style="width:${level}%"></div><i title="Target 80"></i></div><div class="axis"><span>0</span><span>Target 80</span><span>100</span></div>` +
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
        `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="5.5" fill="#16675d" stroke="white" stroke-width="2"><title>${p.x} → ${p.y}</title></circle>`,
    )
    .join('')
  return (
    `<div class="machine"><span>Input</span><b>→</b><strong>?</strong><b>→</b><span>Output</span></div>` +
    (points
      ? `<svg class="plot" viewBox="0 0 296 157" aria-label="Test inputs and outputs">${[0, 3, 6, 9, 12].map((n) => `<path d="M${x(n)} 20V135" stroke="#dce6e4"/><text x="${x(n)}" y="150" text-anchor="middle">${n}</text>`).join('')}<path d="M25 14V136M20 119H281" stroke="#738584" fill="none"/><text x="2" y="117">0</text><text x="2" y="17">${limit}</text>${points}</svg>`
      : '')
  )
}
const guide = {
  smuggle: [
    'Sources',
    'Check the numbers, the people and the time period. Even a small change can add meaning.',
  ],
  overclaim: ['Evidence', '“Linked to” describes a connection. “Caused” needs stronger evidence.'],
  seminar: ['Discussion', 'Leave a pause for other speakers. Use a name when you respond to an idea.'],
  sabotage: [
    'Argument chain',
    'Read the full chain. Would the conclusion still follow if you removed a link?',
  ],
  lexicon: [
    'Definition guide',
    'A good definition names a category and a difference. For example, a triangle is a shape with three sides.',
  ],
  box: [
    'Test results',
    'Try an input that separates two rules. Adding 2 and doubling both give 4 for an input of 2.',
  ],
  auction: ['Your budget', 'Bid 0 to pass. A bid of 3 with a boost counts as 5. If you win, you pay 3.'],
  commons: ['Lake population', 'The team needs at least 80 fish left after season five.'],
  bias: [
    'Group decisions',
    'Predict the total number of Yes answers, including your own if you chose Yes. Your opinion is never scored.',
  ],
  diagnosis: [
    'Case file',
    'This is a fictional case for study. Share one clue and ask which alternative it makes less likely.',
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
