import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        slug: z.string(),
        featured: z.boolean(),
        /** Accent sampled from the project's own imagery (light theme). */
        accent: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
        /** Optional dark-theme accent; falls back to `accent`. */
        accentDark: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
        order: z.number().int().positive(),
        summary: z.string().max(140),
        year: z.number().int().optional(),
        context: z.string().optional(),
        tools: z.array(z.string()),
        team: z.boolean(),
        role: z.string(),
        behanceUrl: z.url().startsWith('https://www.behance.net/gallery/'),
        cover: image(),
        kind: z.string().optional(),
        homeScreen: z.number().int().nonnegative().optional(),
        screens: z.array(
          z.object({
            src: image(),
            alt: z.string().min(1),
            caption: z.string().optional(),
            /** The image has real transparency: keep a plate under it in dark mode. */
            plate: z.boolean().optional(),
          }),
        ),
        problem: z.string().optional(),
        process: z.array(z.string()).optional(),
        learned: z.string().optional(),
      })
      .refine((data) => !data.featured || data.screens.length >= 3, {
        message: 'Featured projects must include at least 3 screens',
        path: ['screens'],
      })
      .refine(
        (data) => !data.featured || (typeof data.kind === 'string' && data.kind.trim().length > 0),
        {
          message: 'Featured projects must include a non-empty kind',
          path: ['kind'],
        },
      )
      .refine(
        (data) =>
          !data.featured ||
          (typeof data.homeScreen === 'number' &&
            data.homeScreen >= 0 &&
            data.homeScreen < data.screens.length),
        {
          message: 'Featured projects must include a valid homeScreen index',
          path: ['homeScreen'],
        },
      ),
});

export const collections = { projects };
