import rss from "@astrojs/rss";
import { SITE } from "@config";
import { getPublishedPosts, postUrl } from "@lib/content";

export async function GET() {
  const posts = await getPublishedPosts();
  return rss({
    title: SITE.title,
    description: SITE.desc,
    site: SITE.website,
    items: posts.map(({ data, id }) => ({
      link: postUrl(id),
      title: data.title,
      description: data.description,
      pubDate: new Date(data.modDatetime ?? data.pubDatetime),
    })),
  });
}
