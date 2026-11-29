// The Factory loop, one ticket from idea to merge. The home page shows the
// steps as a list; About plays them as a pinned scroll story. The ticket and
// its log are an illustration of one run, not a record of a real issue.
export const TICKET = {
  title: "Carousel: snap back on short lists",
  ref: "#215 · carouseldeck",
};

export interface LoopStep {
  name: string;
  // What the step does, in one sentence.
  text: string;
  // The ticket's state and test count while it is in this step.
  state: string;
  tests: string;
  // Log lines the step adds. "hl" marks a failure or finding, "ok" a pass.
  log: { line: string; tone?: "hl" | "ok" }[];
}

export const LOOP: LoopStep[] = [
  {
    name: "Grill",
    text: "A structured interview turns an idea into a spec.",
    state: "spec",
    tests: "0 / 0",
    log: [{ line: "grill · 4 questions · spec written" }],
  },
  {
    name: "Ticket",
    text: "The spec becomes small issues an agent can finish in one go.",
    state: "ready",
    tests: "0 / 0",
    log: [{ line: "ticket #215 · ready-for-agent · priority high" }],
  },
  {
    name: "Red",
    text: "For each issue, a subagent writes a failing test first.",
    state: "red",
    tests: "0 / 3",
    log: [
      { line: "red · test_snaps_back_on_short_list FAILS", tone: "hl" },
      { line: "red · 3 failing tests written", tone: "hl" },
    ],
  },
  {
    name: "Green",
    text: "Then the code, until every test passes.",
    state: "green",
    tests: "3 / 3",
    log: [{ line: "green · 3 / 3 passing · 212 total", tone: "ok" }],
  },
  {
    name: "Review gate",
    text: "A review gate checks the change before anything merges.",
    state: "review",
    tests: "3 / 3",
    log: [
      {
        line: "gate · 2 findings: missing scrollend guard, naming",
        tone: "hl",
      },
      { line: "gate · both fixed · 0 findings", tone: "ok" },
    ],
  },
  {
    name: "Merge",
    text: "Only then does the change merge itself, and the loop picks the next issue.",
    state: "merged",
    tests: "3 / 3",
    log: [{ line: "merged #215 → main · CI green · next #216", tone: "ok" }],
  },
];
