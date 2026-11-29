#!/usr/bin/env node
// Writes src/data/decisions.json from docs/adr in every public repo that a
// Project lists under `repos:`. Run it by hand after a repo gains a decision:
//   GITHUB_TOKEN=$(gh auth token) node scripts/sync-decisions.mjs
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const PROJECTS = "src/content/projects";
const OUT = "src/data/decisions.json";
const token = process.env.GITHUB_TOKEN;

async function gh(path) {
  const res = await fetch(`https://api.github.com/${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

async function reposFromProjects() {
  const repos = new Set();
  for (const f of await readdir(PROJECTS)) {
    if (!f.endsWith(".mdx")) continue;
    const front = (await readFile(join(PROJECTS, f), "utf8")).split(/^---$/m)[1] ?? "";
    const block = front.match(/^repos:\n((?:\s+- .+\n?)+)/m);
    for (const m of block?.[1].matchAll(/- ["']?([^"'\s]+)/g) ?? []) repos.add(m[1]);
  }
  return [...repos].sort();
}

const decisions = [];
for (const repo of await reposFromProjects()) {
  const files = (await gh(`repos/${repo}/contents/docs/adr`)) ?? [];
  for (const f of files) {
    const m = f.name.match(/^(\d+)-.+\.md$/);
    if (!m) continue;
    const body = await (await fetch(f.download_url)).text();
    const heading = body.match(/^#\s+(.+)$/m)?.[1] ?? f.name;
    const title = heading.replace(/^(?:ADR[- ]?\d+|\d{1,4})(?::|\.(?=\s)|\s+-)\s*/i, "").trim();
    const commits = await gh(`repos/${repo}/commits?path=${encodeURIComponent(f.path)}&per_page=100`);
    const date = commits.at(-1).commit.author.date.slice(0, 10);
    decisions.push({ id: `${repo}#${m[1]}`, repo, number: Number(m[1]), title, date, url: f.html_url });
  }
}
decisions.sort((a, b) => a.date.localeCompare(b.date) || a.repo.localeCompare(b.repo) || a.number - b.number);
await writeFile(OUT, JSON.stringify(decisions, null, 2) + "\n");
console.log(`${decisions.length} decisions from ${new Set(decisions.map(d => d.repo)).size} repos → ${OUT}`);
