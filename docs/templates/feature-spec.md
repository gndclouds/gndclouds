---
id: GND-XXX
title: <feature name>
status: proposed            # proposed | partially-built | in-progress | testing | done
area: [site]                # any of: site, content, feed, integration, infra, docs
priority: P2                # P0 (next) | P1 (soon) | P2 (someday)
effort: M                   # S (<1 day) | M (1–3 days) | L (1 wk+)
depends_on: []              # other GND-XXX ids
owner: manual               # manual | agent
---

# GND-XXX — <feature name>

## Goal
One or two sentences: what the user can do when this ships.

## Current state
What already exists in the codebase that this builds on. Cite files
(`src/queries/…`, `src/components/landing/…`, `scripts/…`). If nothing, say so.

## Design
The shape of the solution: flows, components, decisions made. Keep to what an
implementing agent needs; link out rather than duplicating.

## Data shape
Frontmatter keys, `public/data/*.json` schema changes, or "none".

## API surface
New/changed endpoints and queue job types, or "none".

## UI surface
New/changed routes and components, or "none".

## Out of scope
Explicitly what this feature does NOT include.

## Open questions
Decisions still needed from the user. An overnight job must not resolve these
silently — pick the conservative default and flag it in the test report.

## Test plan
Concrete end-to-end scenarios for the build/test protocol. Each becomes a
section of the test report with a recording.
