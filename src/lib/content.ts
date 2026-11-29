import { getCollection, type CollectionEntry } from "astro:content";
import postFilter from "@utils/postFilter";
import { SERIES } from "../data/series";

export type Project = CollectionEntry<"projects">;
export type Post = CollectionEntry<"blog">;
export type Decision = CollectionEntry<"decisions">;
export type Media = Project["data"]["cover"];
export type MediaType = Media["type"];

const byDateDesc = (a: Post, b: Post) =>
  b.data.pubDatetime.getTime() - a.data.pubDatetime.getTime();

// Published Posts, newest first. Scheduled Posts stay hidden (postFilter).
export async function getPublishedPosts(): Promise<Post[]> {
  return (await getCollection("blog", postFilter)).sort(byDateDesc);
}

// Featured Projects in gallery order, then the rest by name.
export async function getProjects(): Promise<Project[]> {
  const all = await getCollection("projects");
  const featured = all
    .filter(p => p.data.featured !== undefined)
    .sort((a, b) => a.data.featured! - b.data.featured!);
  const rest = all
    .filter(p => p.data.featured === undefined)
    .sort((a, b) => a.data.name.localeCompare(b.data.name));
  return [...featured, ...rest];
}

export const isFeatured = (p: Project) => p.data.featured !== undefined;

// A Project's Decisions come only from the public repos it lists, so a
// private Project shows none.
export async function getDecisions(project: Project): Promise<Decision[]> {
  const repos = new Set(project.data.repos);
  return (await getCollection("decisions", d => repos.has(d.data.repo))).sort(
    (a, b) =>
      b.data.date.getTime() - a.data.date.getTime() ||
      a.data.repo.localeCompare(b.data.repo) ||
      b.data.number - a.data.number
  );
}

// The Project's Post, only once it is published.
export async function getProjectPost(
  project: Project
): Promise<Post | undefined> {
  const slug = project.data.post?.id;
  if (!slug) return undefined;
  return (await getPublishedPosts()).find(p => p.id === slug);
}

export interface SeriesPlace {
  name: string;
  part: number;
  total: number;
  parts: { slug: string; title: string; part: number }[];
}

export function seriesOf(slug: string): SeriesPlace | undefined {
  const series = SERIES.find(s => s.posts.some(p => p.slug === slug));
  if (!series) return undefined;
  const parts = series.posts.map((p, i) => ({ ...p, part: i + 1 }));
  return {
    name: series.name,
    part: parts.find(p => p.slug === slug)!.part,
    total: parts.length,
    parts,
  };
}

export const postUrl = (slug: string) => `/blog/${slug}/`;
export const projectUrl = (slug: string) => `/work/${slug}/`;

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

// "16 Sep 2026", in UTC so a build in any time zone prints the same day.
export const formatDate = (date: Date) =>
  `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
