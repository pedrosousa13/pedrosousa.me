import { SITE } from "@config";
import { glob, file } from "astro/loaders";
import { defineCollection, reference } from "astro:content";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: ({ image }) =>
    z.object({
      author: z.string().default(SITE.author),
      pubDatetime: z.date(),
      modDatetime: z.date().optional().nullable(),
      title: z.string(),
      featured: z.boolean().optional(),
      draft: z.boolean().optional(),
      tags: z.array(z.string()).default(["others"]),
      ogImage: image()
        .refine(img => img.width >= 1200 && img.height >= 630, {
          message: "OpenGraph image must be at least 1200 X 630 pixels!",
        })
        .or(z.string())
        .optional(),
      description: z.string(),
      canonicalURL: z.string().optional(),
      readingTime: z.string().optional(),
    }),
});

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
const link = z.object({ label: z.string(), url: z.string().url() });

/*
 * One file per Project in src/content/projects/<slug>.mdx. The body is the
 * Project page's prose. GLOSSARY.md defines every term used here.
 */
const projects = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/projects" }),
  schema: ({ image }) => {
    const media = z.discriminatedUnion("type", [
      z.object({
        type: z.literal("screenshot"),
        image: image(),
        alt: z.string(),
        frame: z.enum(["browser", "phone", "terminal"]),
        address: z.string().optional(),
        // Where to centre the crop (0-1) and how far to zoom in.
        focus: z
          .object({ x: z.number(), y: z.number(), zoom: z.number().min(1) })
          .default({ x: 0.5, y: 0.5, zoom: 1 }),
      }),
      z.object({ type: z.literal("scene"), image: image(), alt: z.string() }),
      z.object({ type: z.literal("artwork"), image: image(), alt: z.string() }),
      z.object({
        type: z.literal("type-card"),
        label: z.string().optional(),
        code: z.string().optional(),
        rows: z.array(z.tuple([z.string(), z.string()])).optional(),
        metric: z.string().optional(),
        bars: z
          .array(
            z.object({ label: z.string(), value: z.number(), unit: z.string() })
          )
          .optional(),
        foot: z.array(z.string()).default([]),
      }),
    ]);

    return z.object({
      name: z.string(),
      kind: z.string(),
      status: z.enum(["released", "coming-soon"]),
      summary: z.string(),
      color: hex,
      ink: z.enum(["dark", "light"]).default("dark"),
      // Position in the homepage gallery, 1 to 6. Absent means index only.
      featured: z.number().int().min(1).max(6).optional(),
      // The Project's own site. When present, the Project page links to it first.
      site: link.optional(),
      links: z.array(link).default([]),
      // owner/name of each public repo. Decisions are shown only for these.
      repos: z.array(z.string()).default([]),
      cover: media,
      gallery: z.array(media).default([]),
      // A real capture of the Project in use: public/recordings/<file>.webm and .mp4.
      recording: z
        .object({ file: z.string(), poster: image(), alt: z.string() })
        .optional(),
      packages: z
        .array(
          z.object({
            name: z.string(),
            summary: z.string(),
            url: z.string().url(),
          })
        )
        .optional(),
      post: reference("blog").optional(),
    });
  },
});

// Written by scripts/sync-decisions.mjs from each public repo's docs/adr.
const decisions = defineCollection({
  loader: file("src/data/decisions.json"),
  schema: z.object({
    repo: z.string(),
    number: z.number(),
    title: z.string(),
    date: z.coerce.date(),
    url: z.string().url(),
  }),
});

export const collections = { blog, projects, decisions };
