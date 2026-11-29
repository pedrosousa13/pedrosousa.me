import type { APIRoute } from "astro";
import { generateOgImageForPost } from "@utils/generateOgImages";
import { getPublishedPosts, type Post } from "@lib/content";

export async function getStaticPaths() {
  return (await getPublishedPosts())
    .filter(post => !post.data.ogImage)
    .map(post => ({ params: { slug: post.id }, props: { post } }));
}

export const GET: APIRoute = async ({ props }) =>
  new Response(await generateOgImageForPost((props as { post: Post }).post), {
    headers: { "Content-Type": "image/png" },
  });
