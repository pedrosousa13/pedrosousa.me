# Page transitions are native cross-document view transitions, with no client router

Moving from a Project card to its Project page morphs the card's image into the page's hero and the card's title into the heading. We do this with the browser's cross-document View Transitions (`@view-transition { navigation: auto; }` and matching `view-transition-name`s), not with Astro's `<ClientRouter />`. Every navigation stays a real page load, and content pages ship no JavaScript of ours.

## Considered Options

- **Astro `<ClientRouter />`.** It animates in every browser and can keep elements alive across pages, but it puts a router script on every page and turns navigation into client-side swaps. Scripts, focus and scroll then behave differently from a normal page load.
- **No transitions.** The simplest choice. We rejected it because the morph is the one motion moment that explains where a visitor went.

## Consequences

Browsers without cross-document view transitions (Firefox, at the time of writing) get an ordinary page load with no animation. This is accepted and is not a bug to "fix" by adding a router. With `prefers-reduced-motion: reduce`, the transition is reduced to a short crossfade or none.
