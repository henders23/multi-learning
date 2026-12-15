import { model } from './course.js'
const blue = '#305997',
  orange = '#af5426',
  green = '#11695b',
  ink = '#244542',
  purple = '#875479'
const line = (x, y, a, b, c, d = '', w = 2) =>
  `<path d="M${x} ${y}L${a} ${b}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}" fill="none"/>`
const label = (x, y, t, anchor = 'middle', color = ink) =>
  `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}">${t}</text>`
const dot = (x, y, c = ink, r = 5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="white" stroke-width="1.6"/>`
const svg = (title, body) =>
  `<svg class="chart" role="img" aria-label="${title}" viewBox="0 0 540 285">${body}</svg>`
function axes(maxX, maxY, h, w = 460) {
  const x = (v) => 50 + (v * w) / maxX,
    y = (v) => 242 - (212 * v) / maxY
  let marks = ''
  for (let k = 0; k <= maxY; k += h)
    marks += line(x(0), y(k), x(maxX), y(k), '#dce4df', '', 1) + label(38, y(k) + 4, k, 'end')
  for (let i = 0; i <= maxX; i += Math.max(1, Math.ceil(maxX / 10))) marks += label(x(i), 260, i)
  return {
    x,
    y,
    marks: marks + line(50, 30, 50, 242, ink, '', 1) + line(50, 242, x(maxX), 242, ink, '', 1),
  }
}
export function diagram(housing, alt, p, pin = 2) {
  const { x, y, marks } = axes(24, 32, 4)
  const m = model(housing, alt, p)
  let content =
    marks +
    label(10, 17, housing ? 'Rent · £100s' : 'Wage · £ / hour', 'start') +
    label(280, 281, housing ? 'Homes · hundreds' : 'Jobs · hundreds')
  content += line(x(0), y(30), x(24), y(6), blue, '', 3)
  if (alt && housing) content += line(x(12), y(0), x(12), y(32), orange, '', 3)
  else content += line(x(0), y(6), x(24), y(30), orange, '', 3)
  if (alt && !housing)
    content += line(x(0), y(6), x(13), y(32), purple, '6 3') + dot(x(8), y(14), purple)
  content +=
    line(x(0), y(p), x(24), y(p), green, '8 4') + label(x(24), y(p) - 6, 'Policy ' + p, 'end', green)
  const pts = [
    [m.d, p],
    [m.s, p],
    [m.q, m.actual],
  ]
  content += line(x(m.q), y(m.actual), x(m.q), y(0), ink, '3 4')
  pts.forEach(([a, b], i) => {
    content += dot(x(a), y(b), [blue, orange, ink][i])
  })
  const [a, b] = pts[pin]
  content += `<circle cx="${x(a)}" cy="${y(b)}" r="10" fill="none" stroke="${ink}" stroke-width="2"/>`
  return (
    svg('Supply and demand with the selected policy line', content) +
    `<div class="legend"><b style="color:${blue}">Demand</b><b style="color:${orange}">Supply</b>${alt && !housing ? '<b style="color:#875479">Marginal labour cost</b>' : ''}<b>● Outcome</b> ◎ Your pin</div>
 <div class="numbers"><div>Market ${housing ? 'rent' : 'wage'}<strong>${m.actual}</strong></div><div>${housing ? 'Rented' : 'Employed'}<strong>${m.q}</strong></div><div>${!housing && alt ? 'Quantity gap' : m.gap === 0 ? 'Balanced' : m.supply > m.demand ? 'Excess supply' : 'Shortage'}<strong>${m.gap}</strong></div></div>
 <p class="hint">At the policy line, demand is ${m.d} and supply is ${m.s}. At the market price, demand is ${m.demand} and supply is ${m.supply}. Quantities are in hundreds.</p>`
  )
}
export function curves(r) {
  const { x, y, marks } = axes(r.demand.length, 45, 5)
  let out = marks + label(14, 17, 'Price · £', 'start') + label(280, 281, 'Units')
  for (const [list, c] of [
    [r.demand, blue],
    [r.supply, orange],
  ])
    list.forEach((p, i) => {
      out += line(x(i), y(p), x(i + 1), y(p), c, '', 3)
      if (i) out += line(x(i), y(list[i - 1]), x(i), y(p), c)
    })
  r.trades.forEach((t, i) => (out += dot(x(i + 0.5), y(t.price))))
  return (
    svg('Demand, supply including tax and prices of completed trades', out) +
    `<div class="legend"><b style="color:${blue}">Demand</b><b style="color:${orange}">Supply incl. tax</b> ● Trade price</div>`
  )
}
export function trend(values) {
  if (values.length < 2) return '<p class="hint">Add a second release to draw a trend.</p>'
  const lo = Math.min(...values),
    hi = Math.max(...values)
  const x = (i) => 49 + (i * 442) / (values.length - 1),
    y = (v) => (hi === lo ? 65 : 102 - (69 * (v - lo)) / (hi - lo))
  let out = ''
  values.forEach((v, i) => {
    if (i) out += line(x(i - 1), y(values[i - 1]), x(i), y(v), green, '', 2.5)
    out += dot(x(i), y(v), green)
    if (values.length <= 7 || i === 0 || i === values.length - 1) out += label(x(i), y(v) - 12, v)
  })
  return `<svg class="chart" role="img" aria-label="Values over time: ${values.join(', ')}" viewBox="0 0 540 130">${out}${label(15, 125, 'Earlier', 'start')}${label(524, 125, 'Latest', 'end')}</svg>`
}
