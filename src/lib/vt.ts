// The one source of view-transition-name values, so a card on a list page and
// the page it opens always name the same element the same way.
export type VtKind = "project-media" | "project-title" | "post-title";

export const vtName = (kind: VtKind, slug: string) =>
  `${kind}-${slug.replace(/[^a-zA-Z0-9-]/g, "-")}`;
