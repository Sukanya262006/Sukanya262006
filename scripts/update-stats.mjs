// Regenerates assets/languages.svg from public GitHub data.
// No dependencies. Run locally with: node scripts/update-stats.mjs
// If GitHub returns something unexpected it exits with an error and keeps the old image.
import { writeFile } from "node:fs/promises";

const USER = "Sukanya262006";
const C = { bg: "#10241f", text: "#f6f1e4", muted: "#a9beb5",
  langs: ["#f2b544", "#7fc8a9", "#e58a6b", "#8fb4e3", "#d9d2bd", "#b79ad6"] };
const SANS = "'Segoe UI', -apple-system, Helvetica, Arial, sans-serif";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

async function get(url) {
  const headers = { "User-Agent": "profile-readme-stats" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.json();
}

const svg = (height, label, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${height}" role="img" aria-label="${esc(label)}">
<style>text{font-family:${SANS};fill:${C.text}}.m{fill:${C.muted};font-size:22px}</style>
<rect width="1000" height="${height}" rx="16" fill="${C.bg}"/>
${body}
</svg>\n`;

function languagesCard(totals) {
  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  if (!sum) throw new Error("No language data returned");
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 6);
  let x = 26, bar = "", legend = "";
  top.forEach(([name, bytes], i) => {
    const w = (bytes / sum) * 948, lx = 26 + (i % 3) * 320, ly = 156 + Math.floor(i / 3) * 44;
    bar += `<rect x="${x.toFixed(1)}" y="86" width="${Math.max(w - 3, 2).toFixed(1)}" height="22" fill="${C.langs[i]}"/>`;
    x += w;
    legend += `<rect x="${lx}" y="${ly - 17}" width="18" height="18" rx="4" fill="${C.langs[i]}"/><text x="${lx + 30}" y="${ly}" font-size="25">${esc(name)}<tspan dx="10" fill="${C.muted}">${((bytes / sum) * 100).toFixed(1)}%</tspan></text>`;
  });
  return svg(top.length > 3 ? 228 : 184, "Languages by code size across public repositories",
    `<text x="26" y="56" font-size="26">Languages by code size, public repositories</text>\n${bar}\n${legend}`);
}

const repos = await get(`https://api.github.com/users/${USER}/repos?per_page=100`);
const own = repos.filter((r) => !r.fork && r.name !== USER);
const totals = {};
for (const langs of await Promise.all(own.map((r) => get(r.languages_url))))
  for (const [name, bytes] of Object.entries(langs)) totals[name] = (totals[name] ?? 0) + bytes;

await writeFile(new URL("../assets/languages.svg", import.meta.url), languagesCard(totals));
console.log("Updated", totals);
