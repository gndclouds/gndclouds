import { normalizeLibraryTagPath } from "@/lib/library-tag-paths";
import type { ContentTypeKey } from "@/lib/content-types";

/**
 * GND-020 — derive a node-link graph from body wikilinks.
 *
 * Only *body* links become edges. Frontmatter is already stripped by
 * gray-matter before `metadata.contentHtml` is set, so `type: [[Journals]]`
 * can never show up here — which matters, because across the db those
 * taxonomy values outnumber real associations roughly three to one
 * (`artifact` x22, `Logs` x7, `Fragments` x4 against ~20 genuine links).
 * Including them would make the most-connected node on the site the word
 * "artifact".
 */

export interface GraphNode {
  slug: string;
  title: string;
  type: ContentTypeKey;
  href: string;
  /** Number of edges pointing at this node; drives node size. */
  inbound: number;
}

export interface GraphEdge {
  from: string;
  to: string;
}

export interface ContentGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/** Loose slug so `[[Carbon Plan]]`, `carbon-plan` and `Carbon_Plan` all meet. */
function slugKey(raw: string): string {
  return normalizeLibraryTagPath(raw)
    .toLowerCase()
    .replace(/\.md$/, "")
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9/-]/g, "")
    .replace(/^.*\//, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Body wikilink targets. Skips `![[…]]` embeds (images/media) by requiring the
 * `[[` not be preceded by `!`.
 */
function extractBodyLinkTargets(body: string): string[] {
  const out: string[] = [];
  const re = /(^|[^!])\[\[([^\]]+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    const inner = m[2];
    if (!inner) continue;
    // `[[Target|label]]` and `[[Target#heading]]` both point at Target.
    const target = inner.split("|")[0].split("#")[0].trim();
    if (target) out.push(target);
  }
  return out;
}

interface GraphInputItem {
  slug: string;
  title: unknown;
  metadata?: { contentHtml?: unknown; [k: string]: unknown };
}

export function buildContentGraph(
  entries: { item: GraphInputItem; type: ContentTypeKey; href: string }[]
): ContentGraph {
  // Resolve a link target to a node: by slug first, then by title.
  const bySlug = new Map<string, string>();
  const byTitle = new Map<string, string>();

  for (const { item } of entries) {
    const k = slugKey(item.slug);
    if (k && !bySlug.has(k)) bySlug.set(k, item.slug);
    const t = typeof item.title === "string" ? slugKey(item.title) : "";
    if (t && !byTitle.has(t)) byTitle.set(t, item.slug);
  }

  const nodes = new Map<string, GraphNode>();
  for (const { item, type, href } of entries) {
    if (nodes.has(item.slug)) continue;
    nodes.set(item.slug, {
      slug: item.slug,
      title:
        typeof item.title === "string" && item.title.trim()
          ? item.title
          : item.slug,
      type,
      href,
      inbound: 0,
    });
  }

  const seen = new Set<string>();
  const edges: GraphEdge[] = [];

  for (const { item } of entries) {
    const body =
      typeof item.metadata?.contentHtml === "string"
        ? item.metadata.contentHtml
        : "";
    if (!body) continue;

    for (const target of extractBodyLinkTargets(body)) {
      const k = slugKey(target);
      if (!k) continue;
      const toSlug = bySlug.get(k) ?? byTitle.get(k);
      // A link to something not published here is not an edge. Dangling links
      // stay dangling rather than becoming phantom nodes.
      if (!toSlug || toSlug === item.slug) continue;

      const key = `${item.slug}->${toSlug}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ from: item.slug, to: toSlug });

      const target_node = nodes.get(toSlug);
      if (target_node) target_node.inbound += 1;
    }
  }

  return { nodes: [...nodes.values()], edges };
}

export interface PositionedNode extends GraphNode {
  x: number;
  y: number;
}

/**
 * Settle a force layout synchronously.
 *
 * Deterministic (seeded, no `Math.random`) so the same content always lays out
 * the same way — a graph that reshuffles on every render is disorienting, and
 * it also keeps SSR and the client in agreement. Runs to completion in one go
 * rather than animating, which means reduced-motion needs no special case.
 */
export function layoutGraph(
  graph: ContentGraph,
  width: number,
  height: number,
  iterations = 320
): PositionedNode[] {
  const n = graph.nodes.length;
  if (n === 0) return [];

  const cx = width / 2;
  const cy = height / 2;

  // Seed on a circle: stable, and avoids the degenerate all-at-centre start.
  const radius = Math.min(width, height) * 0.34;
  const pos: PositionedNode[] = graph.nodes.map((node, i) => {
    const a = (i / n) * Math.PI * 2;
    return { ...node, x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius };
  });

  const idx = new Map(pos.map((p, i) => [p.slug, i]));
  const links = graph.edges
    .map((e) => ({ a: idx.get(e.from), b: idx.get(e.to) }))
    .filter((l): l is { a: number; b: number } => l.a !== undefined && l.b !== undefined);

  const repulsion = 2400;
  const springLength = Math.min(width, height) * 0.14;
  const springK = 0.045;
  const centerK = 0.004;

  for (let step = 0; step < iterations; step++) {
    // Cooling: large early moves, fine adjustment later.
    const cool = 1 - step / iterations;
    const vx = new Float64Array(n);
    const vy = new Float64Array(n);

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dx = pos[i].x - pos[j].x;
        let dy = pos[i].y - pos[j].y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 0.01) {
          // Deterministic nudge for coincident nodes.
          dx = (i - j) * 0.01 + 0.01;
          dy = (j - i) * 0.01 + 0.01;
          d2 = dx * dx + dy * dy;
        }
        const d = Math.sqrt(d2);
        const f = repulsion / d2;
        const ux = (dx / d) * f;
        const uy = (dy / d) * f;
        vx[i] += ux;
        vy[i] += uy;
        vx[j] -= ux;
        vy[j] -= uy;
      }
    }

    for (const { a, b } of links) {
      const dx = pos[b].x - pos[a].x;
      const dy = pos[b].y - pos[a].y;
      const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const f = (d - springLength) * springK;
      const ux = (dx / d) * f;
      const uy = (dy / d) * f;
      vx[a] += ux;
      vy[a] += uy;
      vx[b] -= ux;
      vy[b] -= uy;
    }

    for (let i = 0; i < n; i++) {
      vx[i] += (cx - pos[i].x) * centerK;
      vy[i] += (cy - pos[i].y) * centerK;
      pos[i].x += Math.max(-24, Math.min(24, vx[i])) * cool;
      pos[i].y += Math.max(-24, Math.min(24, vy[i])) * cool;
    }
  }

  // Keep every node inside the viewport with room for its label.
  const pad = 28;
  for (const p of pos) {
    p.x = Math.max(pad, Math.min(width - pad, p.x));
    p.y = Math.max(pad, Math.min(height - pad, p.y));
  }

  return pos;
}
