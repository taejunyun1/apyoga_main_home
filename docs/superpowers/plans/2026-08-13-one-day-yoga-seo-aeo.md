# One-Day Yoga SEO and AI Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make A.P YOGA discoverable as a bookable Gwangju one-day yoga option for travelers across Naver, Google, and AI search while preserving the existing one-page design.

**Architecture:** Keep one canonical landing page and add one visible, useful one-day practice block inside `START HERE`. Mirror the same verified facts in static HTML metadata and a connected JSON-LD graph, and explicitly allow search-oriented AI crawlers only on public paths.

**Tech Stack:** React, TypeScript, Vite, Vitest, JSON-LD, Cloudflare Workers/Wrangler

## Global Constraints

- Preserve the existing one-page visual language and section structure.
- The booking flow is Naver schedule selection followed by direct booking.
- Do not invent one-day pricing, dedicated classes, reviews, or opening hours.
- Structured data must match visible text.
- Keep `/admin`, `/api/`, and `/reservation/rental` out of search crawling.

---

### Task 1: Add SEO and AI crawler contracts

**Files:**
- Create: `tests/one-day-seo-aeo.test.ts`
- Test: `tests/local-seo-static.test.ts`

**Interfaces:**
- Consumes: static `index.html`, `public/robots.txt`, and `StartHereSection.tsx` content
- Produces: regression contracts for metadata, JSON-LD entities, visible copy, and crawler access

- [ ] **Step 1: Write failing tests** that require the one-day title/description, linked `WebSite`/business/`Service` entities, visible one-day booking copy, and explicit OAI crawler rules.
- [ ] **Step 2: Run `npm test -- tests/one-day-seo-aeo.test.ts`** and confirm failures refer to missing one-day SEO/AEO content.

### Task 2: Implement metadata and machine-readable entities

**Files:**
- Modify: `index.html`
- Modify: `public/robots.txt`
- Modify: `tests/local-seo-static.test.ts`

**Interfaces:**
- Consumes: canonical URL `https://apyoga.co.kr/` and verified business facts
- Produces: crawlable HTML metadata and JSON-LD `@graph`

- [ ] **Step 1: Update metadata** with a concise local one-day yoga title and a traveler-focused summary.
- [ ] **Step 2: Add a static initial HTML summary** containing the same business, location, and booking facts shown in React.
- [ ] **Step 3: Connect JSON-LD nodes** using `#website`, `#studio`, and `#one-day-yoga` identifiers.
- [ ] **Step 4: Add OAI search crawler groups** while preserving sensitive-path exclusions.
- [ ] **Step 5: Run the focused SEO tests** and confirm the machine-readable contract passes.

### Task 3: Add the visible one-day practice block

**Files:**
- Modify: `src/components/StartHereSection.tsx`
- Modify: `src/styles/landing.css`
- Test: `tests/one-day-seo-aeo.test.ts`

**Interfaces:**
- Consumes: `reservationUrl` and existing `trackInteraction("naver_reservation", "start_here")`
- Produces: visible `ONE-DAY PRACTICE` content and Naver reservation link

- [ ] **Step 1: Add the semantic content block** after the three start cards using an `h3`, factual copy, a compact fact list, and the existing reservation URL.
- [ ] **Step 2: Style the block** with existing color, border, font, spacing, focus, and mobile tokens.
- [ ] **Step 3: Run the focused test** and confirm the visible-content contract passes.

### Task 4: Verify and publish

**Files:**
- Verify: all changed production and test files

**Interfaces:**
- Consumes: completed SEO/AEO implementation
- Produces: verified Cloudflare production deployment

- [ ] **Step 1: Run `npm test -- --run`** and confirm zero failures.
- [ ] **Step 2: Run `npm run build`** and confirm TypeScript and Vite complete successfully.
- [ ] **Step 3: Run `npx wrangler --version` and `npx wrangler deploy --dry-run`** to verify Wrangler and configuration.
- [ ] **Step 4: Run `npm run deploy`** and record the production version.
- [ ] **Step 5: Fetch the live landing, robots, and sitemap URLs** and confirm the new content and `200` responses.
