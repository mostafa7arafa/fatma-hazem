import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeContext: gsap.Context | null = null;

export function teardownPageMotion(): void {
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

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (targets.length === 0) return;

  activeContext = gsap.context(() => {
    if (reducedMotion) {
      for (const el of targets) {
        gsap.from(el, {
          opacity: 0,
          duration: 0.3,
          ease: 'power2.out',
          immediateRender: false,
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true,
          },
        });
      }
      return;
    }

    // Headings: rise 24px + fade, 0.9s expo.out
    for (const heading of document.querySelectorAll<HTMLElement>('[data-reveal="heading"]')) {
      gsap.from(heading, {
        y: 24,
        opacity: 0,
        duration: 0.9,
        ease: 'expo.out',
        immediateRender: false,
        scrollTrigger: {
          trigger: heading,
          start: 'top 90%',
          once: true,
        },
      });
    }

    // Work rows: cover slides in 40px from its side with subtle clip-path inset; copy follows 0.08s later
    for (const row of document.querySelectorAll<HTMLElement>('[data-reveal="work-row"]')) {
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
          immediateRender: false,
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
          immediateRender: false,
          scrollTrigger: {
            trigger: row,
            start: 'top 88%',
            once: true,
          },
        });
      }
    }

    // Experience items: stagger 0.06s
    const expItems = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal="experience-item"]'),
    );
    if (expItems.length > 0) {
      gsap.from(expItems, {
        y: 18,
        opacity: 0,
        duration: 0.75,
        stagger: 0.06,
        ease: 'expo.out',
        immediateRender: false,
        scrollTrigger: {
          trigger: expItems[0],
          start: 'top 90%',
          once: true,
        },
      });
    }

    // About groups: stagger 0.07s
    const aboutGroups = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal="about-group"]'),
    );
    if (aboutGroups.length > 0) {
      gsap.from(aboutGroups, {
        y: 18,
        opacity: 0,
        duration: 0.8,
        stagger: 0.07,
        ease: 'expo.out',
        immediateRender: false,
        scrollTrigger: {
          trigger: aboutGroups[0],
          start: 'top 90%',
          once: true,
        },
      });
    }

    // Contact email: subtle scale from 0.96
    for (const email of document.querySelectorAll<HTMLElement>('[data-reveal="contact-email"]')) {
      gsap.from(email, {
        scale: 0.96,
        opacity: 0,
        duration: 0.85,
        ease: 'expo.out',
        immediateRender: false,
        scrollTrigger: {
          trigger: email,
          start: 'top 92%',
          once: true,
        },
      });
    }

    // Case sections & gallery figures
    for (const block of document.querySelectorAll<HTMLElement>(
      '[data-reveal="case-section"], [data-reveal="gallery-figure"]',
    )) {
      gsap.from(block, {
        y: 20,
        opacity: 0,
        duration: 0.85,
        ease: 'expo.out',
        immediateRender: false,
        scrollTrigger: {
          trigger: block,
          start: 'top 90%',
          once: true,
        },
      });
    }
  });
}
