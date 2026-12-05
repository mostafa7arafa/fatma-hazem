const DESKTOP_MIN = 901;

export function buildRulers(): void {
  if (window.innerWidth < DESKTOP_MIN) return;
  const rx = document.querySelector<HTMLElement>('.ruler.x');
  const ry = document.querySelector<HTMLElement>('.ruler.y .strip');
  if (!rx || !ry) return;

  rx.querySelectorAll('span').forEach((s) => s.remove());
  ry.querySelectorAll('span').forEach((s) => s.remove());

  for (let x = 0; x < window.innerWidth; x += 100) {
    const s = document.createElement('span');
    s.style.left = `${x - 20}px`;
    s.textContent = String(x);
    rx.appendChild(s);
  }

  const h = document.documentElement.scrollHeight;
  ry.style.height = `${h}px`;
  for (let y = 0; y < h; y += 100) {
    const s = document.createElement('span');
    s.style.top = `${y}px`;
    s.textContent = String(y);
    ry.appendChild(s);
  }
}

export function syncRulerScroll(): void {
  const strip = document.querySelector<HTMLElement>('.ruler.y .strip');
  if (!strip) return;
  strip.style.transform = `translateY(${-window.scrollY}px)`;
}
