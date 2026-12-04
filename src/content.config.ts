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
        order: z.number().int().positive(),
        summary: z.string().max(140),
        year: z.number().int().optional(),
        context: z.string().optional(),
        tools: z.array(z.string()),
        team: z.boolean(),
        role: z.string(),
        behanceUrl: z.url().startsWith('https://www.behance.net/gallery/'),
        cover: image(),
        screens: z.array(
          z.object({
            src: image(),
            alt: z.string().min(1),
            caption: z.string().optional(),
          }),
        ),
        problem: z.string().optional(),
        process: z.array(z.string()).optional(),
        learned: z.string().optional(),
        pendingFatma: z.boolean().optional(),
      })
      .refine((data) => !data.featured || data.screens.length >= 3, {
        message: 'Featured projects must include at least 3 screens',
        path: ['screens'],
      }),
});

export const collections = { projects };
