const DESKTOP_MIN = 901;

export function drawNoodles(flow: HTMLElement, animate: boolean): void {
  const svg = flow.querySelector<SVGSVGElement>('#noodles');
  if (!svg || window.innerWidth < DESKTOP_MIN) return;

  const r0 = flow.getBoundingClientRect();
  const boards = Array.from(flow.querySelectorAll<HTMLElement>('.board .face')).map((f) =>
    f.getBoundingClientRect(),
  );

  let html = '';
  for (let i = 0; i < boards.length - 1; i++) {
    const a = boards[i];
    const c = boards[i + 1];
    const x1 = a.right - r0.left;
    const y1 = a.top - r0.top + a.height * 0.5;
    const x2 = c.left - r0.left;
    const y2 = c.top - r0.top + c.height * 0.5;
    const mx = (x1 + x2) / 2;
    html +=
      `<circle cx="${x1}" cy="${y1}" r="3.5"/>` +
      `<path d="M${x1} ${y1} C${mx} ${y1},${mx} ${y2},${x2 - 6} ${y2}"/>` +
      `<path d="M${x2 - 11} ${y2 - 5} L${x2 - 3} ${y2} L${x2 - 11} ${y2 + 5}"/>`;
  }
  svg.innerHTML = html;

  if (animate) {
    svg.querySelectorAll<SVGPathElement>('path').forEach((p, i) => {
      const length = p.getTotalLength();
      p.animate(
        [
          { strokeDasharray: String(length), strokeDashoffset: String(length) },
          { strokeDasharray: String(length), strokeDashoffset: '0' },
        ],
        { duration: 520, delay: i * 120, easing: 'ease-out', fill: 'backwards' },
      );
    });
  }
}
