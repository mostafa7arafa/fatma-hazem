export function shouldDowngrade(fps: number): boolean {
  return fps < 45;
}

export function probeFps(
  sample: (cb: FrameRequestCallback) => number,
  frames = 30,
): Promise<number> {
  return new Promise((resolve) => {
    if (frames <= 0) {
      resolve(0);
      return;
    }

    const deltas: number[] = [];
    let prev: number | null = null;

    const tick: FrameRequestCallback = (time) => {
      if (prev === null) {
        prev = time;
        sample(tick);
        return;
      }

      deltas.push(time - prev);
      prev = time;

      if (deltas.length < frames) {
        sample(tick);
        return;
      }

      const sorted = [...deltas].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      const median =
        sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

      resolve(median > 0 ? 1000 / median : 0);
    };

    sample(tick);
  });
}
