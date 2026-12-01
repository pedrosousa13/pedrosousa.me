import type { CollectionEntry } from "astro:content";
import { SITE } from "@config";

const domain = new URL(SITE.website).hostname.toUpperCase();
const label = {
  fontFamily: "Geist Mono",
  fontSize: 26,
  letterSpacing: "0.08em",
};
const rule = "2px solid #111214";

export default (post: CollectionEntry<"blog">) => {
  return (
    <div
      style={{
        background: "#D3A596",
        color: "#111214",
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 72px",
      }}
    >
      <div
        style={{
          ...label,
          borderBottom: rule,
          paddingBottom: 16,
        }}
      >
        {domain}
      </div>

      <p
        style={{
          fontFamily: "Inter Tight",
          fontSize: 84,
          fontWeight: 800,
          lineHeight: 0.98,
          letterSpacing: "-0.015em",
          margin: 0,
          overflowWrap: "break-word",
          textWrap: "balance",
          lineClamp: 4,
        }}
      >
        {post.data.title}
      </p>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          ...label,
          borderTop: rule,
          paddingTop: 16,
        }}
      >
        <span>{post.data.author.toUpperCase()}</span>
        <span>{post.data.pubDatetime.toISOString().slice(0, 10)}</span>
      </div>
    </div>
  );
};
