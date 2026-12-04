import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeContext: gsap.Context | null = null;
let refreshCleanup: (() => void) | null = null;

function isBelowFold(el: HTMLElement): boolean {
  return el.getBoundingClientRect().top >= window.innerHeight;
}

export function teardownPageMotion(): void {
  if (refreshCleanup) {
    refreshCleanup();
    refreshCleanup = null;
  }
  if (activeContext) {
    activeContext.revert();
    activeContext = null;
  }
  for (const trigger of ScrollTrigger.getAll()) {
    trigger.kill();
  }
}

export function initPageMotion(): void {
  teardownPageMotion();

  if (window.location.hash && window.scrollY === 0) {
    try {
      const hashTarget = document.querySelector<HTMLElement>(window.location.hash);
      if (hashTarget && hashTarget.getBoundingClientRect().top > window.innerHeight) {
        hashTarget.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
      }
    } catch {
      // ignore invalid hash selector
    }
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (targets.length === 0) return;

  activeContext = gsap.context(() => {
    if (reducedMotion) {
      for (const el of targets) {
        if (!isBelowFold(el)) continue;
        gsap.from(el, {
          opacity: 0,
          duration: 0.3,
          ease: 'power2.out',
          immediateRender: true,
          scrollTrigger: {
            trigger: el,
            start: 'top 96%',
            once: true,
          },
        });
      }
      return;
    }

    // Headings: rise 24px + fade, 0.9s expo.out
    for (const heading of document.querySelectorAll<HTMLElement>('[data-reveal="heading"]')) {
      if (!isBelowFold(heading)) continue;
      gsap.from(heading, {
        y: 24,
        opacity: 0,
        duration: 0.9,
        ease: 'expo.out',
        immediateRender: true,
        scrollTrigger: {
          trigger: heading,
          start: 'top 96%',
          once: true,
        },
      });
    }

    // Work rows: cover slides in 40px from its side with subtle clip-path inset; copy follows 0.08s later
    for (const row of document.querySelectorAll<HTMLElement>('[data-reveal="work-row"]')) {
      if (!isBelowFold(row)) continue;
      const isReverse = row.classList.contains('work-row--reverse');
      const media = row.querySelector<HTMLElement>('[data-reveal-media]');
      const copy = row.querySelector<HTMLElement>('[data-reveal-copy]');

      if (media) {
        gsap.from(media, {
          x: isReverse ? 40 : -40,
          opacity: 0,
          clipPath: isReverse ? 'inset(0 0% 0 8%)' : 'inset(0 8% 0 0%)',
          duration: 0.95,
          ease: 'expo.out',
          immediateRender: true,
          clearProps: 'clipPath',
          scrollTrigger: {
            trigger: row,
            start: 'top 88%',
            once: true,
          },
        });
      }

      if (copy) {
        gsap.from(copy, {
          y: 22,
          opacity: 0,
          duration: 0.85,
          delay: 0.08,
          ease: 'expo.out',
          immediateRender: true,
          scrollTrigger: {
            trigger: row,
            start: 'top 88%',
            once: true,
          },
        });
      }
    }

    // Experience items: stagger 0.06s (only below-the-fold items)
    const expItems = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal="experience-item"]'),
    ).filter(isBelowFold);
    if (expItems.length > 0) {
      gsap.from(expItems, {
        y: 18,
        opacity: 0,
        duration: 0.75,
        stagger: 0.06,
        ease: 'expo.out',
        immediateRender: true,
        scrollTrigger: {
          trigger: expItems[0],
          start: 'top 90%',
          once: true,
        },
      });
    }

    // About groups: stagger 0.07s (only below-the-fold groups)
    const aboutGroups = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal="about-group"]'),
    ).filter(isBelowFold);
    if (aboutGroups.length > 0) {
      gsap.from(aboutGroups, {
        y: 18,
        opacity: 0,
        duration: 0.8,
        stagger: 0.07,
        ease: 'expo.out',
        immediateRender: true,
        scrollTrigger: {
          trigger: aboutGroups[0],
          start: 'top 90%',
          once: true,
        },
      });
    }

    // Contact email: subtle scale from 0.96
    for (const email of document.querySelectorAll<HTMLElement>('[data-reveal="contact-email"]')) {
      if (!isBelowFold(email)) continue;
      gsap.from(email, {
        scale: 0.96,
        opacity: 0,
        duration: 0.85,
        ease: 'expo.out',
        immediateRender: true,
        scrollTrigger: {
          trigger: email,
          start: 'top 96%',
          once: true,
        },
      });
    }

    // Case sections & gallery figures
    for (const block of document.querySelectorAll<HTMLElement>(
      '[data-reveal="case-section"], [data-reveal="gallery-figure"]',
    )) {
      if (!isBelowFold(block)) continue;
      gsap.from(block, {
        y: 20,
        opacity: 0,
        duration: 0.85,
        ease: 'expo.out',
        immediateRender: true,
        scrollTrigger: {
          trigger: block,
          start: 'top 90%',
          once: true,
        },
      });
    }
  });

  // Safety net: refresh ScrollTrigger after next frame, fonts, and window load
  let active = true;
  const doRefresh = () => {
    if (active) ScrollTrigger.refresh();
  };
  const rafId = window.requestAnimationFrame(doRefresh);
  const timerId = window.setTimeout(doRefresh, 150);
  window.addEventListener('load', doRefresh, { once: true });
  window.addEventListener('hashchange', doRefresh);
  if (document.fonts && typeof document.fonts.ready?.then === 'function') {
    void document.fonts.ready.then(doRefresh);
  }
  refreshCleanup = () => {
    active = false;
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(timerId);
    window.removeEventListener('load', doRefresh);
    window.removeEventListener('hashchange', doRefresh);
  };
}
