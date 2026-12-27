// يبني projects-registry.json من projects-map.json + projects.json
// الفكرة: كل عقدة في الخريطة لازم يكون لها سجل مشروع حقيقي (id/name/url/status/code).
import fs from "node:fs";

const map = JSON.parse(fs.readFileSync("projects-map.json", "utf8"));
const portal = JSON.parse(fs.readFileSync("projects.json", "utf8"));

const portalByUrl = new Map();
for (const p of Array.isArray(portal) ? portal : []) {
  if (p && p.url) portalByUrl.set(p.url.trim(), p);
}

const registry = map.nodes.map((n) => {
  const p = n.url ? portalByUrl.get(n.url.trim()) : null;
  return {
    id: n.id,
    code: n.code,
    name: n.name,
    short_name: n.short_name || n.short,
    url: n.url || "مش مسجّل",
    gh: n.gh || "مش مسجّل",
    status: n.status || "مش مسجّل",
    branch_id: n.branch_id,
    in_portal_cards: !!p,
    portal_card: p ? { name: p.name, desc: p.desc, status: p.status } : null,
  };
});

fs.writeFileSync("projects-registry.json", JSON.stringify({
  meta: {
    generated_from: ["projects-map.json", "projects.json"],
    generated_at: new Date().toISOString().slice(0, 10),
    count: registry.length,
    portal_cards_matched: registry.filter((r) => r.in_portal_cards).length,
  },
  projects: registry,
}, null, 2) + "\n", "utf8");

console.log(`registry: ${registry.length} مشروع · ${registry.filter((r) => r.in_portal_cards).length} منهم ليهم كارت في projects.json`);
