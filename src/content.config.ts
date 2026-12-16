import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
const key = z.string().regex(/^[a-z0-9-]+$/);
export const collections = {
  posts: defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/posts" }),
    schema: z.object({
      pair: key,
      lang: z.enum(["en", "es"]),
      path: key,
      title: z.string().min(1),
      summary: z
        .string()
        .trim()
        .nullish()
        .transform((value) => value || undefined),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      tags: z.array(key).min(1),
      ideas: z
        .record(z.string().min(1), z.number().int().positive())
        .optional(),
      minutes: z.number().int().positive().optional(),
      status: z.enum(["published", "example", "draft"]),
      sourceHash: z.string().optional(),
    }),
  }),
};
