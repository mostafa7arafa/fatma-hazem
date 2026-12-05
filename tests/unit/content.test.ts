import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import { site } from '../../src/data/site';

interface ProjectFrontmatter {
  title: string;
  slug: string;
  featured: boolean;
  order: number;
  summary: string;
  year?: number;
  context?: string;
  tools: string[];
  team: boolean;
  role: string;
  behanceUrl: string;
  cover: string;
  kind?: string;
  homeScreen?: number;
  screens: { src: string; alt: string; caption?: string }[];
  problem?: string;
  process?: string[];
  learned?: string;
  pendingFatma?: boolean;
}

const PROJECTS_DIR = path.resolve('src/content/projects');

function loadProjects(): { filePath: string; raw: string; data: ProjectFrontmatter }[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  return fs
    .readdirSync(PROJECTS_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((file) => {
      const filePath = path.join(PROJECTS_DIR, file);
      const raw = fs.readFileSync(filePath, 'utf-8');
      const { data } = matter(raw);
      return { filePath, raw, data: data as ProjectFrontmatter };
    });
}

describe('projects content collection', () => {
  const projects = loadProjects();

  it('contains all 11 projects with orders 1-11', () => {
    expect(projects).toHaveLength(11);
    const orders = projects.map((p) => p.data.order).sort((a, b) => a - b);
    expect(orders).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('has exactly 5 featured projects in the required order (1-5)', () => {
    const featured = projects
      .filter((p) => p.data.featured)
      .sort((a, b) => a.data.order - b.data.order);

    expect(featured).toHaveLength(5);
    expect(featured.map((p) => p.data.slug)).toEqual([
      'ser-el-sanaa',
      'taxico',
      'educational-dashboard',
      'resrvo',
      'book-store',
    ]);
    expect(featured.map((p) => p.data.order)).toEqual([1, 2, 3, 4, 5]);
  });

  it('sets team=true and exact role only for ser-el-sanaa, taxico, and resrvo', () => {
    const teamSlugs = new Set(['ser-el-sanaa', 'taxico', 'resrvo']);
    const visualSoloSlugs = new Set(['iti-illustrator', 'iti-social']);

    for (const { data } of projects) {
      if (teamSlugs.has(data.slug)) {
        expect(data.team).toBe(true);
        expect(data.role).toBe('Team project · Fatma led design and research');
      } else if (visualSoloSlugs.has(data.slug)) {
        expect(data.team).toBe(false);
        expect(data.role).toBe('Solo project · Visual design');
      } else {
        expect(data.team).toBe(false);
        expect(data.role).toBe('Solo project · UI/UX design');
      }
    }
  });

  it('gives every featured project >= 3 screens with non-empty alt and existing assets', () => {
    for (const { filePath, data } of projects) {
      const coverPath = path.resolve(path.dirname(filePath), data.cover);
      expect(fs.existsSync(coverPath), `missing cover for ${data.slug}: ${data.cover}`).toBe(true);

      if (data.featured) {
        expect(data.screens.length).toBeGreaterThanOrEqual(3);
        for (const screen of data.screens) {
          expect(screen.alt.trim().length).toBeGreaterThan(0);
          const screenPath = path.resolve(path.dirname(filePath), screen.src);
          expect(fs.existsSync(screenPath), `missing screen for ${data.slug}: ${screen.src}`).toBe(
            true,
          );
        }
      } else {
        expect(data.screens).toEqual([]);
      }
    }
  });

  it('gives every featured project a kind and a valid homeScreen index', () => {
    const featured = projects.filter((p) => p.data.featured);
    for (const { data } of featured) {
      expect(typeof data.kind, `missing kind for ${data.slug}`).toBe('string');
      expect(data.kind!.trim().length, `empty kind for ${data.slug}`).toBeGreaterThan(0);
      expect(Number.isInteger(data.homeScreen), `missing/invalid homeScreen for ${data.slug}`).toBe(
        true,
      );
      expect(data.homeScreen!).toBeGreaterThanOrEqual(0);
      expect(data.homeScreen!).toBeLessThan(data.screens.length);
    }
  });

  it('validates summary length (<= 140 chars) and Behance gallery URLs', () => {
    for (const { data } of projects) {
      expect(data.summary.trim().length).toBeGreaterThan(0);
      expect(data.summary.length).toBeLessThanOrEqual(140);
      expect(data.behanceUrl.startsWith('https://www.behance.net/gallery/')).toBe(true);
    }
  });

  it('never contains private phone numbers', () => {
    const phoneDigits = /115\s*813\s*5896/;
    for (const { raw } of projects) {
      expect(raw).not.toMatch(phoneDigits);
    }
    expect(JSON.stringify(site)).not.toMatch(phoneDigits);
  });
});

describe('site data', () => {
  it('defines 5 experience entries with expected client URLs and no URL for Argaam', () => {
    expect(site.experience).toHaveLength(5);

    const byClient = new Map(site.experience.map((entry) => [entry.client, entry]));
    expect(byClient.get('Premium Card')?.url).toBe('https://premiumcard.net/');
    expect(byClient.get('Knfrm')?.url).toBe('https://knfrm.com/');
    expect(byClient.get('Lugmety')?.url).toBe('https://lugmety.com/');
    expect(byClient.get('Argaam')?.url).toBeUndefined();
    expect(byClient.get('34ML Careers')?.url).toBe('https://34ml.com/careers/');
  });

  it('includes required identity, contact links, and pending hero line flag', () => {
    expect(site.name).toBe('Fatma Hazem');
    expect(site.title).toBe('UI/UX & Product Designer');
    expect(site.heroLinePending).toBe(true);
    expect(site.email).toBe('fatmahazem233@gmail.com');
    expect(site.linkedin).toBe('https://www.linkedin.com/in/fatma-hazem-38221b240');
    expect(site.behance).toBe('https://www.behance.net/fatmahazem1');
    expect(site.cvPath).toBe('/cv/Fatma_Hazem_CV.pdf');
  });

  it('lists only confirmed store links', () => {
    const byClient = new Map(site.experience.map((entry) => [entry.client, entry]));
    expect(byClient.get('Premium Card')?.appStore).toBe(
      'https://apps.apple.com/eg/app/premium-card/id551094202',
    );
    expect(byClient.get('Argaam')?.appStore).toBe('https://apps.apple.com/app/id6705133734');
    const withStores = site.experience.filter((e) => e.appStore || e.googlePlay);
    expect(withStores.map((e) => e.client)).toEqual(['Premium Card', 'Argaam']);
    expect(site.experience.filter((e) => e.googlePlay)).toEqual([]);
    expect(byClient.get('Lugmety')?.appStore).toBeUndefined();
  });

  it('gives every experience entry a non-empty short label', () => {
    for (const entry of site.experience) {
      expect(typeof entry.short, `missing short for ${entry.client}`).toBe('string');
      expect(entry.short.trim().length, `empty short for ${entry.client}`).toBeGreaterThan(0);
    }
  });

  it('defines 4 processSteps with TAXICO screen indices [2, 5, 7, 0]', () => {
    expect(site.processSteps).toHaveLength(4);
    expect(site.processSteps.map((s) => s.screen)).toEqual([2, 5, 7, 0]);
    for (const step of site.processSteps) {
      expect(step.label.trim().length).toBeGreaterThan(0);
      expect(step.title.trim().length).toBeGreaterThan(0);
      expect(step.text.trim().length).toBeGreaterThan(0);
    }
  });

  it('defines 4 systems entries referencing existing projects and valid screen indices', () => {
    const projects = loadProjects();
    const bySlug = new Map(projects.map((p) => [p.data.slug, p.data]));

    expect(site.systems).toHaveLength(4);
    for (const item of site.systems) {
      const project = bySlug.get(item.project);
      expect(project, `unknown project slug in site.systems: ${item.project}`).toBeDefined();
      expect(Number.isInteger(item.screen)).toBe(true);
      expect(item.screen).toBeGreaterThanOrEqual(0);
      expect(item.screen).toBeLessThan(project!.screens.length);
      expect(item.tag.trim().length).toBeGreaterThan(0);
      expect(item.title.trim().length).toBeGreaterThan(0);
      expect(item.text.trim().length).toBeGreaterThan(0);
    }
  });
});
