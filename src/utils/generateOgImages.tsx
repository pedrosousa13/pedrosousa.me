import satori, { type SatoriOptions } from "satori";
import { Resvg } from "@resvg/resvg-js";
import { type CollectionEntry } from "astro:content";
import geistMono from "@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2?inline";
import interTight800 from "./og-templates/inter-tight-latin-800.woff2?inline";
import postOgImage from "./og-templates/post";

const fontBuffer = (url: string) =>
  Buffer.from(url.slice(url.indexOf(",") + 1), "base64");

const options: SatoriOptions = {
  width: 1200,
  height: 630,
  embedFont: true,
  fonts: [
    {
      name: "Inter Tight",
      // Satori renders variable fonts at their default weight. Pin wght=800
      // from the site's Inter Tight Latin font with fonttools varLib.instancer.
      data: fontBuffer(interTight800),
      weight: 800,
      style: "normal",
    },
    {
      name: "Geist Mono",
      data: fontBuffer(geistMono),
      weight: 400,
      style: "normal",
    },
  ],
};

function svgBufferToPngBuffer(svg: string) {
  const resvg = new Resvg(svg);
  const pngData = resvg.render();
  return new Uint8Array(pngData.asPng());
}

export async function generateOgImageForPost(post: CollectionEntry<"blog">) {
  const svg = await satori(postOgImage(post), options);
  return svgBufferToPngBuffer(svg);
}
