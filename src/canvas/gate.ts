export interface ShouldBuildOptions {
  reducedMotion: boolean;
  built: boolean;
  force: boolean;
  isHome: boolean;
}

const WEIGHT_LABELS: Record<number, string> = {
  400: 'Regular',
  450: 'Regular',
  500: 'Medium',
  550: 'Semibold',
  600: 'Semibold',
};

export function shouldBuild(o: ShouldBuildOptions): boolean {
  return o.isHome && !o.reducedMotion && (o.force || !o.built);
}

export function styleName(fontSizePx: number, weight: number): string {
  const label = WEIGHT_LABELS[weight] ?? String(weight);
  return `Geist ${label}, ${Math.round(fontSizePx)}`;
}
