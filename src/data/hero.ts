// The home hero's rotating line, "I build <kind>.". Each kind takes the colour
// of a Project, so the hero changes colour with the word. Most borrow a
// Project of that kind; the broad opener takes deck.cool's, so React packages,
// whose only Project that is, borrows Pintapop's to still change colour.
export const HERO_KINDS = [
  { kind: "things", project: "deck-cool" },
  { kind: "React packages", project: "pintapop" },
  { kind: "browser extensions", project: "cue" },
  { kind: "terminal apps", project: "onda" },
  { kind: "iOS apps", project: "liftable" },
  { kind: "macOS apps", project: "barista" },
  { kind: "agent loops", project: "factory" },
];
