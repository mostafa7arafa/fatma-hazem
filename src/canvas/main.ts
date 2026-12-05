import { initHomeBuild } from './build';
import { initDesignMode } from './inspector';
import { drawNoodles } from './noodles';
import { initParallax } from './parallax';
import { buildRulers, syncRulerScroll } from './rulers';
import { initNavigation } from './scroll';
import { initTheme } from './theme';
import { initTour } from './tour';

let initialized = false;

export function initCanvas(): void {
  if (initialized) return;
  initialized = true;

  initTheme();
  initDesignMode();
  initNavigation();
  initTour();
  initHomeBuild();
  initParallax();

  const updateLayoutDecor = (): void => {
    buildRulers();
    syncRulerScroll();
    const flow = document.getElementById('flow');
    if (flow && !document.documentElement.classList.contains('building')) {
      drawNoodles(flow, false);
    }
  };

  updateLayoutDecor();
  window.addEventListener('load', updateLayoutDecor);
  window.addEventListener('resize', () => {
    const flow = document.getElementById('flow');
    if (flow && !document.documentElement.classList.contains('building')) {
      drawNoodles(flow, false);
    }
  });
}

if (typeof window !== 'undefined') {
  initCanvas();
}
