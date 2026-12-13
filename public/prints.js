// Vector prints for the collection, drawn from a common set of curves.
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
export function orbits() {
  return `<svg viewBox="0 0 550 300" class="orbits" aria-hidden="true" fill="none">
 <g transform="translate(275 150) scale(.87) rotate(-24)">
 ${['#b6ecdf', '#efc489', '#f2a9af', '#9fccfb', '#c3b9fa']
   .map(
     (colour, k) => `<g stroke="${colour}" transform="rotate(${k * 72})">
 ${many(15, (i) => `<ellipse rx="${147 - i * 2.7}" ry="${77 - i * 1.6}" cy="-59" transform="rotate(${i * 0.92})" stroke-width=".85" opacity=".84"/>`)}
 <circle cy="-136" r="5.3" fill="${colour}" stroke="#0e443f" stroke-width="2"/></g>`,
   )
   .join('')}
 </g></svg>`
}
export function print(id) {
  const pattern = {
    slides: many(
      10,
      (i) => `<path d="M${-5 + i * 12} 111 l30 -82 h101 l-30 82Z" opacity="${0.36 + i * 0.06}"/>`,
    ),
    atlas: many(
      3,
      (k) =>
        `<g transform="rotate(${120 * k} 120 76)">${many(10, (i) => `<circle cx="120" cy="46" r="${19 + i * 3}"/>`)}</g>`,
    ),
    data: many(
      21,
      (i) => `<path d="M${27 + i * 9} 117v${-23 - i * 3 - 20 * Math.cos(i * 0.46)}" stroke-width="4"/>`,
    ),
    missing: many(18, (i) => `<path d="M12 ${42 + 3 * i}c50 -104 70 100 114 0s74 83 112 -5"/>`),
    review: many(
      19,
      (i) =>
        `<rect x="${32 + i * 3}" y="25" width="118" height="90" transform="rotate(${36 - i * 4} 120 70)"/>`,
    ),
  }
  return `<svg aria-hidden="true" class="print" viewBox="0 0 240 140" fill="none" stroke="currentColor" stroke-width="1.15">${pattern[id]}</svg>`
}
