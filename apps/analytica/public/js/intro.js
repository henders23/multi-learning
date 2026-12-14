
// Draw the lines from each highlight to its bubble, as in the real app.
(function () {
  const svg = document.getElementById("wires");
  const pairs = [["w1", "b1", "#14A38B", ""], ["w2", "b2", "#6D4AFF", "5 4"], ["w3", "b3", "#8FA3C7", ""]];
  function draw() {
    if (!svg.getClientRects().length) return;
    const s = svg.getBoundingClientRect();
    svg.innerHTML = pairs.map(([w, b, c, d]) => {
      const wr = document.getElementById(w).getClientRects();
      const br = document.getElementById(b).getBoundingClientRect();
      const pr = document.getElementById("paper").getBoundingClientRect();
      const r = wr[0];
      const x1 = r.left - s.left, y1 = r.bottom - s.top;
      const edge = pr.left - s.left + 1;
      const x2 = br.right - s.left, y2 = br.top + 26 - s.top;
      const mx = (edge + x2) / 2;
      return `<path d="M${x1} ${y1} H ${edge} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="2"${d ? ` stroke-dasharray="${d}"` : ""}/><circle cx="${x2}" cy="${y2}" r="4" fill="${c}"/>`;
    }).join("");
    requestAnimationFrame(draw);
  }
  document.fonts ? document.fonts.ready.then(draw) : draw();
})();
