// Original illustrations in a common 360 × 170 drawing space.
const ink = '#202032',
  paper = '#fffdf1',
  yellow = '#ffda55',
  lilac = '#ab90ff',
  mint = '#6ddeb7',
  pink = '#ff879d',
  orange = '#ff7651',
  blue = '#66aff9'
const path = (d, f = 'none', w = 3.5) => `<path d="${d}" fill="${f}" stroke-width="${w}"/>`
const circle = (x, y, r, f = paper, w = 3.5) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke-width="${w}"/>`
const ellipse = (x, y, a, b, f = ink, w = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke-width="${w}"/>`
const rect = (x, y, a, b, r, f = paper) =>
  `<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}" fill="${f}"/>`
const at = (x, y, body, angle = 0, scale = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${body}</g>`
const star = (x, y, r, f = paper) =>
  at(x, y, path('M0 -13 Q1 -1 11 0 Q1 1 0 13 Q-1 1 -11 0 Q-1 -1 0 -13Z', f, 2.6), 12, r)
const rays = (x, y, a = 0) => at(x, y, path('M0 0l-14 -3 M6 -9l-13 -13 M16 -14l-3 -13', 'none', 4), a)
const eyes = (x, y, a = 0) => at(x, y, ellipse(-10, 0, 4.2, 9) + ellipse(10, 0, 4.2, 9), a)
const smile = (x, y) => at(x, y, path('M-10 0Q0 15 11 0', 'none', 3.7))
const face = (x, y) =>
  eyes(x, y) +
  smile(x, y + 14) +
  ellipse(x - 22, y + 11, 6, 3, pink) +
  ellipse(x + 22, y + 11, 6, 3, pink)
const dots = (x, y) =>
  at(
    x,
    y,
    Array.from({ length: 12 }, (_, i) => circle((i % 4) * 7, Math.floor(i / 4) * 7, 1.3, ink, 0)).join(
      '',
    ),
  )
const mask =
  path('M-42 -8 Q-35 -22 0 -14 Q36 -22 42 -8 C48 16 21 23 9 13 Q0 6 -9 13 C-21 23 -48 16 -42 -8Z', ink) +
  ellipse(-17, 0, 11, 12, paper) +
  ellipse(17, 0, 11, 12, paper) +
  ellipse(-13, 1, 4, 8) +
  ellipse(21, 1, 4, 8)
const book =
  path('M-60 -40 Q-30 -53 0 -35 Q30 -53 60 -40V45 Q34 34 0 50 Q-35 34 -60 45Z', ink) +
  path('M-55 -49Q-21 -59 0 -41 Q22 -59 55 -49V35Q23 27 0 42 Q-20 27 -55 35Z', paper) +
  path('M0 -40V41 M-45 -36Q-27 -40 -12 -32 M12 -32Q27 -40 45 -36')
const bubble = (f, inside) =>
  path('M-54 0C-54 -54 54 -54 54 0Q54 28 27 36L33 55L5 40Q-54 43 -54 0Z', f) + inside
const drawings = {
  smuggle:
    at(
      159,
      85,
      rect(-43, -53, 90, 111, 7, ink) +
        rect(-46, -57, 90, 111, 7) +
        path('M12 -57L44 -26H18Q12 -26 12 -32Z', yellow) +
        path('M-31 -36H-8 M-31 23H28 M-31 35H10') +
        at(-3, -4, mask, 3, 0.91),
      -12,
    ) +
    at(
      218,
      89,
      rect(-8, 27, 18, 55, 7, ink) +
        rect(-7, 35, 15, 44, 6, yellow) +
        circle(0, 0, 35, yellow) +
        circle(0, 0, 27, '#98e2ff') +
        path('M-19 -3Q-16 -18 -1 -19', '#98e2ff', 4) +
        path('M9 10L17 2'),
      -44,
    ) +
    star(275, 43, 1.05, yellow) +
    rays(97, 65, -9) +
    star(86, 125, 0.78),
  overclaim:
    at(
      170,
      88,
      rect(-31, 5, 23, 60, 6, ink) +
        rect(-34, 4, 21, 59, 5, yellow) +
        rect(-64, -14, 25, 28, 10, lilac) +
        path('M-48 -23H-14Q12 -23 47 -51V51Q12 23 -14 23H-48Z', paper) +
        rect(-52, -24, 14, 48, 6, lilac) +
        ellipse(47, 0, 19, 54, yellow, 4) +
        ellipse(49, 0, 11, 40, ink, 2) +
        ellipse(43, 0, 6, 16, pink) +
        at(-8, -6, face(0, 0), 0, 0.76),
      -18,
    ) +
    at(
      261,
      55,
      path('M-7 -19Q-6 -26 5 -23Q12 -21 8 -12L4 7H-4Z', yellow) + circle(0, 19, 5, yellow),
      15,
    ) +
    rays(245, 104, 175) +
    star(88, 53, 1) +
    star(106, 132, 0.7, yellow),
  seminar:
    at(218, 73, bubble(yellow, eyes(0, -6) + ellipse(0, 14, 6, 8)), 12) +
    at(
      150,
      91,
      path('M-54 0C-54 -54 54 -54 54 0Q54 41 -5 40L-33 55L-27 35Q-54 28 -54 0Z', paper) +
        eyes(-1, -10) +
        ellipse(0, 10, 6, 5) +
        ellipse(-24, 2, 6, 3, pink),
      -10,
    ) +
    at(
      159,
      120,
      path(
        'M-9 15V-22C-9 -34 3 -34 3 -22V-4Q10 -9 15 -2Q24 -5 25 4Q37 3 32 17Q30 31 15 33H1Q-11 33 -24 13C-29 5 -21 0 -15 7Z',
        lilac,
      ) + path('M3 -3V5M15 -2V6M25 4V9'),
      -7,
    ) +
    star(86, 96, 0.85, yellow) +
    star(263, 126, 1) +
    rays(121, 42, -20),
  sabotage:
    at(
      180,
      86,
      path(
        'M-52 -49H-19C-37 -83 35 -83 18 -49H51V-12C16 -31 16 30 51 12V49H15C32 16 -31 16 -15 49H-52V14C-88 30 -88 -30 -52 -14Z',
        lilac,
      ) +
        at(-7, -9, mask, -4, 0.85) +
        path('M-10 14Q0 21 8 10'),
      -10,
    ) +
    at(262, 107, path('M-17 -23H18V23H-17V9C-43 24 -43 -21 -17 -9Z', paper), 22) +
    rays(242, 40, 110) +
    star(90, 57, 0.8) +
    star(103, 132, 1, paper),
  lexicon:
    at(
      180,
      91,
      rect(-65, -37, 130, 89, 6, blue) +
        book +
        path('M29 -51V-21L39 -29L48 -21V-51Z', orange) +
        at(-6, -8, eyes(0, 0) + smile(0, 15), 0, 1.3),
      -8,
    ) +
    at(89, 81, path('M-6 21L-6 -20H7V21L0 34Z', yellow) + path('M-6 20H7M-6 -10H6'), -24) +
    star(268, 66, 1.1, yellow) +
    rays(145, 29, -25),
  box:
    at(
      179,
      90,
      path('M-59 -30L0 -61L59 -30V33L0 65L-59 33Z', lilac) +
        path('M-59 -30L0 0L59 -30L0 -61Z', paper) +
        path('M0 0L59 -30V33L0 65Z', ink) +
        path('M-23 -31L0 -44L24 -31L0 -19Z', ink) +
        at(-30, 12, face(0, 0), 18, 0.72) +
        at(
          30,
          14,
          '<text fill="#ffdc66" stroke="none" font-size="43" font-weight="900" x="-11" y="17">?</text>',
          -17,
        ),
      -9,
    ) +
    path('M69 89H106L93 76M106 89L93 102 M250 89H287L274 76M287 89L274 102') +
    star(111, 40, 0.75) +
    star(253, 132, 1, yellow),
  auction:
    at(
      174,
      78,
      rect(-9, -6, 18, 100, 6, ink) +
        rect(-10, 34, 20, 68, 6, lilac) +
        rect(-43, -23, 86, 49, 5, yellow) +
        rect(-55, -31, 18, 65, 5, paper) +
        rect(37, -31, 18, 65, 5, paper) +
        at(0, -6, face(0, 0), 0, 0.8),
      -46,
    ) +
    rect(91, 137, 90, 12, 6, ink) +
    rect(100, 125, 72, 13, 6, yellow) +
    star(249, 41, 1.1) +
    rays(91, 96, -32) +
    star(273, 97, 0.8, yellow),
  commons:
    path('M30 117Q42 127 54 117T78 117M266 127Q278 137 290 127T314 127') +
    at(
      182,
      88,
      path('M28 -22Q55 -53 77 -39Q60 -6 77 29Q47 35 26 17Z', orange) +
        path('M-33 -31Q-7 -76 24 -47L35 -20 M-29 24Q-8 68 16 34', orange) +
        path('M-73 -2Q-41 -73 43 -10Q55 0 40 14Q-26 72 -73 8Z', yellow) +
        path('M-6 -36Q15 -1 -6 38L11 31Q30 -1 12 -29Z', paper) +
        at(-35, -10, face(0, 0), 0, 0.82) +
        path('M16 8Q-16 -10 -9 17Q0 25 16 8Z', orange),
      -8,
    ) +
    circle(95, 53, 9) +
    circle(116, 30, 5) +
    star(279, 52, 0.85),
  bias:
    at(
      183,
      83,
      path('M-73 -16L-17 -42L0 -32L18 -42L73 -16L0 43Z', ink) +
        circle(-38, 0, 38, paper) +
        circle(38, 0, 38, paper) +
        circle(-38, 0, 29, '#94ddff') +
        circle(38, 0, 29, pink) +
        eyes(-38, -5) +
        eyes(38, -5) +
        at(-38, 9, smile(0, 0), 0, 0.8) +
        path('M28 14Q38 2 48 14 M-5 38Q0 45 6 38'),
      -9,
    ) +
    star(88, 127, 0.9, yellow) +
    rays(111, 44, -9) +
    star(274, 103, 1),
  diagnosis:
    at(
      180,
      84,
      rect(-47, -51, 100, 115, 9, ink) +
        rect(-51, -55, 100, 115, 9, paper) +
        rect(-23, -64, 46, 19, 6, mint) +
        path('M-32 -13H-12V-33H10V-13H30V9H10V29H-12V9H-32Z', mint) +
        path('M-33 44H13'),
      -10,
    ) +
    at(
      216,
      86,
      path('M-17 -41V-14C-17 21 29 20 29 -14V-41 M7 13V23C7 65 -44 65 -44 28', 'none', 6) +
        circle(-44, 22, 14, yellow) +
        circle(-44, 22, 5) +
        circle(-17, -41, 5) +
        circle(29, -41, 5),
      15,
    ) +
    star(87, 84, 1.2, yellow) +
    rays(266, 37, 103),
}
export const art = (id) =>
  `<svg aria-hidden="true" class="art" viewBox="0 0 360 170" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><g opacity=".2">${dots(49, 36) + dots(288, 103)}</g>${drawings[id]}</svg>`
export const logo = `<svg viewBox="0 0 50 46" width="47" height="44" fill="none" stroke="${ink}" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">${at(19, 23, rect(-13, -17, 26, 34, 6, yellow), -17) + at(30, 23, rect(-15, -18, 30, 36, 6, lilac) + at(0, -4, eyes(0, 0) + smile(0, 13), 0, 0.54), 10)}</svg>`
