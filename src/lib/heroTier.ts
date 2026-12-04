export type HeroTier = 'webgl' | 'css' | 'static';

export interface HeroTierEnv {
  webgl2: boolean;
  reducedMotion: boolean;
  deviceMemory?: number;
  cores?: number;
  saveData?: boolean;
}

export function chooseHeroTier(env: HeroTierEnv): HeroTier {
  if (env.reducedMotion) return 'static';
  if (env.saveData) return 'css';
  if (!env.webgl2) return 'css';
  if (env.deviceMemory !== undefined && env.deviceMemory <= 2) return 'css';
  if (env.cores !== undefined && env.cores <= 2) return 'css';
  return 'webgl';
}
