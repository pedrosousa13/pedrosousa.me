// The one source of view transition styles, so a card on a list page and the
// page it opens always name the same element the same way. The class lets
// global.css animate every Project image, Project title or Post title alike.
export type VtKind = "project-media" | "project-title" | "post-title";

export const vt = (kind: VtKind, slug: string) => ({
  viewTransitionName: `${kind}-${slug.replace(/[^a-zA-Z0-9-]/g, "-")}`,
  viewTransitionClass: kind,
  // The morph scales a snapshot by its box's width. A title's box hugs its
  // text, so it scales by type size, not by how wide its column is.
  ...(kind !== "project-media" && { width: "fit-content" }),
});

export type Vt = ReturnType<typeof vt>;
