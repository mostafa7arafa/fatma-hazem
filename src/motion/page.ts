import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeContext: gsap.Context | null = null;
let runtimeCleanup: (() => void) | null = null;

function isBelowFold(el: HTMLElement): boolean {
  return el.getBoundingClientRect().top >= window.innerHeight;
}

export function teardownPageMotion(): void {
  if (runtimeCleanup) {
    runtimeCleanup();
    runtimeCleanup = null;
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

  // Track every animated element so the IntersectionObserver safety net can rescue it
  const animatedEls = new Set<HTMLElement>();

  activeContext = gsap.context(() => {
    if (reducedMotion) {
      for (const el of targets) {
        if (!isBelowFold(el)) continue;
        animatedEls.add(el);
        gsap.fromTo(
          el,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.3,
            ease: 'power2.out',
            clearProps: 'opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 96%',
              once: true,
            },
          },
        );
      }
      return;
    }

    // Headings: rise 24px + fade, 0.9s expo.out
    for (const heading of document.querySelectorAll<HTMLElement>('[data-reveal="heading"]')) {
      if (!isBelowFold(heading)) continue;
      animatedEls.add(heading);
      gsap.fromTo(
        heading,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          ease: 'expo.out',
          clearProps: 'opacity,transform',
          scrollTrigger: {
            trigger: heading,
            start: 'top 96%',
            once: true,
          },
        },
      );
    }

    // Work rows: cover slides in 40px from its side with subtle clip-path inset; copy follows 0.08s later
    for (const row of document.querySelectorAll<HTMLElement>('[data-reveal="work-row"]')) {
      if (!isBelowFold(row)) continue;
      const isReverse = row.classList.contains('work-row--reverse');
      const media = row.querySelector<HTMLElement>('[data-reveal-media]');
      const copy = row.querySelector<HTMLElement>('[data-reveal-copy]');

      if (media) {
        animatedEls.add(media);
        gsap.fromTo(
          media,
          {
            x: isReverse ? 40 : -40,
            opacity: 0,
            clipPath: isReverse ? 'inset(0 0% 0 8%)' : 'inset(0 8% 0 0%)',
          },
          {
            x: 0,
            opacity: 1,
            clipPath: 'inset(0 0% 0 0%)',
            duration: 0.95,
            ease: 'expo.out',
            clearProps: 'opacity,transform,clipPath',
            scrollTrigger: {
              trigger: row,
              start: 'top 92%',
              once: true,
            },
          },
        );
      }

      if (copy) {
        animatedEls.add(copy);
        gsap.fromTo(
          copy,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            delay: 0.08,
            ease: 'expo.out',
            clearProps: 'opacity,transform',
            scrollTrigger: {
              trigger: row,
              start: 'top 92%',
              once: true,
            },
          },
        );
      }
    }

    // Experience items: stagger 0.06s (only below-the-fold items)
    const expItems = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal="experience-item"]'),
    ).filter(isBelowFold);
    if (expItems.length > 0) {
      for (const el of expItems) animatedEls.add(el);
      gsap.fromTo(
        expItems,
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.06,
          ease: 'expo.out',
          clearProps: 'opacity,transform',
          scrollTrigger: {
            trigger: expItems[0],
            start: 'top 95%',
            once: true,
          },
        },
      );
    }

    // About groups: stagger 0.07s (only below-the-fold groups)
    const aboutGroups = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal="about-group"]'),
    ).filter(isBelowFold);
    if (aboutGroups.length > 0) {
      for (const el of aboutGroups) animatedEls.add(el);
      gsap.fromTo(
        aboutGroups,
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.07,
          ease: 'expo.out',
          clearProps: 'opacity,transform',
          scrollTrigger: {
            trigger: aboutGroups[0],
            start: 'top 95%',
            once: true,
          },
        },
      );
    }

    // Contact email: subtle scale from 0.96
    for (const email of document.querySelectorAll<HTMLElement>('[data-reveal="contact-email"]')) {
      if (!isBelowFold(email)) continue;
      animatedEls.add(email);
      gsap.fromTo(
        email,
        { scale: 0.96, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.85,
          ease: 'expo.out',
          clearProps: 'opacity,transform',
          scrollTrigger: {
            trigger: email,
            start: 'top 96%',
            once: true,
          },
        },
      );
    }

    // Case sections & gallery figures
    for (const block of document.querySelectorAll<HTMLElement>(
      '[data-reveal="case-section"], [data-reveal="gallery-figure"]',
    )) {
      if (!isBelowFold(block)) continue;
      animatedEls.add(block);
      gsap.fromTo(
        block,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          ease: 'expo.out',
          clearProps: 'opacity,transform',
          scrollTrigger: {
            trigger: block,
            start: 'top 95%',
            once: true,
          },
        },
      );
    }
  });

  // Safety net 1: IntersectionObserver rescues any element still not at opacity 1 after 1.2s
  let active = true;
  const timers = new Set<number>();

  const rescueElement = (el: HTMLElement) => {
    if (!active) return;
    const opacity = Number.parseFloat(window.getComputedStyle(el).opacity);
    if (opacity < 0.99) {
      gsap.set(el, {
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        clearProps: 'opacity,transform,clipPath',
      });
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        io.unobserve(el);
        const t = window.setTimeout(() => {
          timers.delete(t);
          rescueElement(el);
        }, 1200);
        timers.add(t);
      }
    },
    { threshold: 0 },
  );

  for (const el of animatedEls) {
    io.observe(el);
  }

  // Safety net 2: Refresh ScrollTrigger after lazy images load, fonts ready, next frame, and load
  let refreshRaf: number | null = null;
  const scheduleRefresh = () => {
    if (!active || refreshRaf !== null) return;
    refreshRaf = window.requestAnimationFrame(() => {
      refreshRaf = null;
      if (active) ScrollTrigger.refresh();
    });
  };

  const lazyImgCleanups: (() => void)[] = [];
  for (const img of document.querySelectorAll<HTMLImageElement>('img')) {
    if (!img.complete) {
      img.addEventListener('load', scheduleRefresh, { once: true });
      lazyImgCleanups.push(() => img.removeEventListener('load', scheduleRefresh));
    }
  }

  const timerId = window.setTimeout(scheduleRefresh, 150);
  window.addEventListener('load', scheduleRefresh, { once: true });
  window.addEventListener('hashchange', scheduleRefresh);
  if (document.fonts && typeof document.fonts.ready?.then === 'function') {
    void document.fonts.ready.then(scheduleRefresh);
  }

  runtimeCleanup = () => {
    active = false;
    io.disconnect();
    for (const t of timers) window.clearTimeout(t);
    timers.clear();
    if (refreshRaf !== null) {
      window.cancelAnimationFrame(refreshRaf);
      refreshRaf = null;
    }
    window.clearTimeout(timerId);
    window.removeEventListener('load', scheduleRefresh);
    window.removeEventListener('hashchange', scheduleRefresh);
    for (const cleanup of lazyImgCleanups) cleanup();
  };
}
