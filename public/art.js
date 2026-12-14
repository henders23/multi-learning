// Each game has a small, single-ink study in geometry. All drawings use the same plate.
const series = (n, draw) => Array.from({ length: n }, (_, k) => draw(k / (n - 1), k)).join('')
const path = (d) => `<path d="${d}"/>`
const ring = (x, y, rx, ry = rx, angle = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${angle} ${x} ${y})"/>`
const plates = {
  upgrade: series(14, (t) =>
    path(`M8 ${61 - 25 * t} L40 ${69 - 42 * t} L72 ${56 - 44 * t} L104 ${24 - 20 * t}`),
  ),
  imposter: series(13, (t) => ring(32 + 47 * t, 39, 23, 32 - 16 * Math.sin(t * Math.PI), t * 80)),
  analytica: series(16, (t) =>
    path(`M6 ${17 + t * 39} Q30 ${-8 + t * 52} 56 ${36 + t * 34} Q82 ${5 + t * 40} 106 ${20 + t * 37}`),
  ),

  smuggle: series(11, (t) => path(`M${13 + 29 * t} ${31 - 21 * t} l46 7 8 39 -46 -7Z`)),
  overclaim: series(14, (t) =>
    path(`M10 ${67 - 27 * t}C38 ${58 - 44 * t} 64 ${80 + 12 * t} 103 ${41 - 34 * t}`),
  ),
  seminar: series(
    9,
    (t) => ring(34 + 16 * t, 40, 23, 30 - 10 * t, 27) + ring(78 - 16 * t, 40, 23, 30 - 10 * t, -27),
  ),
  sabotage: series(12, (t) =>
    path(
      `M12 ${38 + 2 * t}L${37 + 12 * t} ${9 + 17 * t} 52 ${37 + 33 * t}Z M100 ${42 - 2 * t}L${75 - 12 * t} ${71 - 17 * t} 60 ${43 - 33 * t}Z`,
    ),
  ),
  lexicon: series(11, (t) =>
    path(
      `M56 67Q31 ${49 - 25 * t} 13 ${59 - 30 * t}L${13 + 26 * t} ${28 - 18 * t}Q50 ${21 + 12 * t} 56 32Q62 ${21 + 12 * t} ${99 - 26 * t} ${28 - 18 * t}L99 ${59 - 30 * t}Q81 ${49 - 25 * t} 56 67Z`,
    ),
  ),
  box:
    series(10, (t) => path(`M22 ${22 + 35 * t}l34 -16 34 16 -34 16Z`)) +
    path('M22 22V57M56 6V41M90 22V57M56 38V73'),
  auction: series(12, (t) =>
    path(`M12 ${53 - 28 * t} L56 ${69 - 33 * t}L100 ${34 - 24 * t}L56 ${53 - 36 * t}Z`),
  ),
  commons: series(
    12,
    (t) =>
      `<g transform="translate(${54 + 12 * t} ${40 - t * 7}) scale(${1 - 0.82 * t})">${path('M-45 13C-48 -7 -34 -5 -24 -18S7 -34 25 -26S54 0 39 8S25 32 5 28S-42 36 -45 13Z')}</g>`,
  ),
  bias: series(18, (t) => ring(56, 40, 34, 13, 170 * t)),
  diagnosis: series(12, (t) =>
    path(
      `M8 ${51 - 23 * t}C29 ${67 - 24 * t} 31 ${-9 + 10 * t} 53 ${23 + 37 * t}S79 ${17 + 75 * t} 104 ${29 + 23 * t}`,
    ),
  ),
}
export const art = (id) =>
  `<svg aria-hidden="true" class="art" viewBox="0 0 112 80" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">${plates[id]}</svg>`
export const logo = `<svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true" fill="#1d1b17"><path d="M2 6 16.6 13.2V32L2 24.7Z"/><path d="M34 6 19.4 13.2V32L34 24.7Z"/><path d="M8 5 18 0 28 5 18 10Z" fill="#b4532a"/></svg>`
