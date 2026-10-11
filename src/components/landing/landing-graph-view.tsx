"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CONTENT_TYPES } from "@/lib/content-types";
import {
  buildContentGraph,
  layoutGraph,
  type PositionedNode,
} from "@/lib/content-graph";
import type { TabItem, TabItemType } from "@/components/landing/hover-preview-card";
import { formatCardHeading } from "@/lib/markdown-to-card-plain-text";

/**
 * GND-020 — the archive as a node-link graph.
 *
 * SVG, not WebGL. The reference (andrewtrousdale.com) loads d3 and renders
 * `node`/`link`/`graph` into SVG with no three.js anywhere, so this follows
 * that rather than the word "3D". The force layout is hand-rolled in
 * `lib/content-graph.ts` to avoid adding a d3 dependency for ~45 nodes.
 *
 * Accessibility: the SVG is decorative and `aria-hidden`; the same nodes are
 * rendered as a real, focusable list beneath it, so the graph is never the
 * only route to a page. The layout settles synchronously and never animates,
 * which means prefers-reduced-motion needs no special case.
 */

const VIEWBOX_W = 760;
const VIEWBOX_H = 560;

function nodeRadius(inbound: number): number {
  // Capped so a single hub cannot dominate the frame.
  return Math.min(5 + inbound * 1.9, 13);
}

function NodeShape({
  node,
  dimmed,
  active,
}: {
  node: PositionedNode;
  dimmed: boolean;
  active: boolean;
}) {
  const config = CONTENT_TYPES[node.type];
  const r = nodeRadius(node.inbound);
  const opacity = dimmed ? 0.18 : 1;
  const stroke = active ? config.color : "transparent";

  const common = {
    fill: config.color,
    opacity,
    stroke,
    strokeWidth: active ? 2 : 0,
  };

  switch (config.shape) {
    case "circle":
      return <circle cx={node.x} cy={node.y} r={r} {...common} />;
    case "square":
      return (
        <rect
          x={node.x - r * 0.88}
          y={node.y - r * 0.88}
          width={r * 1.76}
          height={r * 1.76}
          {...common}
        />
      );
    case "triangle": {
      const h = r * 1.5;
      return (
        <polygon
          points={`${node.x},${node.y - h} ${node.x + r * 1.25},${node.y + h * 0.62} ${node.x - r * 1.25},${node.y + h * 0.62}`}
          {...common}
        />
      );
    }
    case "ring":
      return (
        <circle
          cx={node.x}
          cy={node.y}
          r={r}
          fill="none"
          opacity={opacity}
          stroke={config.color}
          strokeWidth={active ? 3 : 2}
        />
      );
  }
}

interface LandingGraphViewProps {
  items: { item: TabItem; type: TabItemType }[];
}

export default function LandingGraphView({ items }: LandingGraphViewProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  const { nodes, edges, neighbours } = useMemo(() => {
    const graph = buildContentGraph(
      items.map(({ item, type }) => ({
        item,
        type,
        href: `${CONTENT_TYPES[type].routePrefix ?? ""}/${item.slug}`,
      }))
    );
    const positioned = layoutGraph(graph, VIEWBOX_W, VIEWBOX_H);
    const bySlug = new Map(positioned.map((n) => [n.slug, n]));

    // Adjacency for the hover highlight.
    const adj = new Map<string, Set<string>>();
    for (const e of graph.edges) {
      if (!adj.has(e.from)) adj.set(e.from, new Set());
      if (!adj.has(e.to)) adj.set(e.to, new Set());
      adj.get(e.from)!.add(e.to);
      adj.get(e.to)!.add(e.from);
    }

    return {
      nodes: positioned,
      edges: graph.edges
        .map((e) => ({ a: bySlug.get(e.from), b: bySlug.get(e.to) }))
        .filter(
          (e): e is { a: PositionedNode; b: PositionedNode } =>
            !!e.a && !!e.b
        ),
      neighbours: adj,
    };
  }, [items]);

  const linkedCount = useMemo(
    () => nodes.filter((n) => neighbours.has(n.slug)).length,
    [nodes, neighbours]
  );

  if (nodes.length === 0) {
    return (
      <p className="py-8 text-sm text-gray-500 dark:text-gray-400">
        Nothing to graph yet.
      </p>
    );
  }

  const isDimmed = (slug: string) =>
    hovered !== null && hovered !== slug && !neighbours.get(hovered)?.has(slug);

  return (
    <div className="py-2">
      {/* Honest about density rather than pretending the graph is rich. */}
      <p className="mb-2 px-1 font-mono text-[10px] uppercase tracking-[0.1em] text-primary-black/40 dark:text-textDark/45">
        {nodes.length} entries · {edges.length} links · {linkedCount} connected
      </p>

      {/* Phone: a force graph under ~600px is unusable, so it is hidden there
          and the list below stands on its own. */}
      <div className="hidden sm:block">
        <svg
          viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
          className="h-auto w-full rounded-2xl border border-primary-black/[0.08] bg-primary-white dark:border-white/[0.08] dark:bg-zinc-900"
          aria-hidden
          focusable="false"
        >
          <g>
            {edges.map(({ a, b }, i) => {
              const dim =
                hovered !== null &&
                a.slug !== hovered &&
                b.slug !== hovered;
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="currentColor"
                  className="text-primary-black/25 dark:text-textDark/25"
                  strokeWidth={hovered && !dim ? 1.6 : 1}
                  opacity={dim ? 0.12 : 1}
                />
              );
            })}
          </g>
          <g>
            {nodes.map((node) => (
              <g
                key={node.slug}
                onMouseEnter={() => setHovered(node.slug)}
                onMouseLeave={() => setHovered(null)}
                style={{ cursor: "pointer" }}
              >
                <NodeShape
                  node={node}
                  dimmed={isDimmed(node.slug)}
                  active={hovered === node.slug}
                />
                {/* Labels only for hubs, or whatever is hovered — otherwise
                    45 labels collide into noise. */}
                {hovered === node.slug || node.inbound >= 2 ? (
                  <text
                    x={node.x}
                    y={node.y - nodeRadius(node.inbound) - 5}
                    textAnchor="middle"
                    className="fill-primary-black/70 dark:fill-textDark/70"
                    style={{ fontSize: 10, fontFamily: "ui-monospace, monospace" }}
                    opacity={isDimmed(node.slug) ? 0.2 : 1}
                  >
                    {formatCardHeading(node.title).slice(0, 34)}
                  </text>
                ) : null}
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* The real, accessible surface. Also the whole view on phones. */}
      <ul className="mt-3 flex flex-col gap-y-0.5">
        {[...nodes]
          .sort((a, b) => b.inbound - a.inbound || a.title.localeCompare(b.title))
          .map((node) => {
            const degree = neighbours.get(node.slug)?.size ?? 0;
            return (
              <li key={node.slug} className="min-w-0">
                <Link
                  href={node.href}
                  onMouseEnter={() => setHovered(node.slug)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(node.slug)}
                  onBlur={() => setHovered(null)}
                  className="group flex min-h-8 w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-primary-black transition-colors hover:bg-gray-100 dark:text-textDark dark:hover:bg-white/[0.06]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="inline-flex size-3 shrink-0 items-center justify-center"
                      style={{ color: CONTENT_TYPES[node.type].color }}
                      aria-hidden
                    >
                      <svg viewBox="0 0 12 12" width="8" height="8">
                        {CONTENT_TYPES[node.type].shape === "square" ? (
                          <rect x="1.8" y="1.8" width="8.4" height="8.4" fill="currentColor" />
                        ) : CONTENT_TYPES[node.type].shape === "triangle" ? (
                          <path d="M6 1.4 L10.8 10.1 H1.2 Z" fill="currentColor" />
                        ) : CONTENT_TYPES[node.type].shape === "ring" ? (
                          <circle cx="6" cy="6" r="3.9" fill="none" stroke="currentColor" strokeWidth="1.6" />
                        ) : (
                          <circle cx="6" cy="6" r="4.5" fill="currentColor" />
                        )}
                      </svg>
                    </span>
                    <span className="sr-only">{CONTENT_TYPES[node.type].label}</span>
                    <span className="min-w-0 truncate text-sm">
                      {formatCardHeading(node.title)}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-primary-black/35 dark:text-textDark/40">
                    {degree > 0 ? `${degree} link${degree === 1 ? "" : "s"}` : "—"}
                  </span>
                </Link>
              </li>
            );
          })}
      </ul>
    </div>
  );
}
