# Frontend Task Split: Two-Person Plan (Mock-Only POC)

**Context:** the POC is a **frontend-only build with mocked data**. There are no live integrations and no backend. Screen numbers (S01 to S22) and requirement codes refer to `Agentic_Honeypot_UI_Feature_Spec.md`.

**Deadlines:** abstract due **27 Dec 2026**. Put real screenshots of the mock UI in the abstract. Fit the later sprints to your actual hackathon date.

**Names:** the two people are called **A** and **B** below. Fill in real names here:

- **A (Operations):** ______________________
- **B (Intelligence & Evidence):** ______________________

---

## 1. Split principle

| | A: Operations side | B: Intelligence & Evidence side |
|---|---|---|
| Theme | Live work: cases, conversations, approvals, controls, simulation | What the data means: indicators, correlation, profiles, evidence, reports |
| Hero screen | S08 Conversation View | S11 Intelligence Graph & Correlation |
| Owns the "feel" of | Autonomy, pause, takeover, guardrails, web agent | Evidence-linking, hash chain, exports, verification |

If one person is clearly stronger at graph and data visualization, **swap the owners of S08 and S11**, since these two are the most demanding.

---

## 2. Screen ownership

Size key: **L** = 2+ days, **M** = 1 to 1.5 days, **S** = under half a day.

### Person A: Operations

| Screen | Size | Requirements covered |
|---|---|---|
| S08 Conversation View (thread, reasoning panel, controls, autonomy dial) | L | a2 to a7, d1 to d7, j3 to j5, Section C record tab |
| S10 Web Agent Session Viewer | L | b1 to b10 |
| S05 Unified Inbox | M | a5, a6, i |
| S01 Command Center | M | i |
| S03 Case Wizard, S02 Case List, S03w Case Workspace | M | c1 to c3 |
| S06 Engagement Approval | M | j1, j2, c2, c3 |
| S13 Approvals & Alerts | M | i, j |
| S14 Agent Activity Monitor | M | e |
| S15 Policy & Guardrails | M | j2, d-scope, D5, D6 |
| S22 Test Lab and guided demo stepper | M | E1 to E6, D3 |

### Person B: Intelligence & Evidence

| Screen | Size | Requirements covered |
|---|---|---|
| S11 Intelligence Graph & Correlation (graph, tiers, suggestion queue) | L | g, j7 |
| S18 Evidence Vault (real SHA-256, hash chain, export package) | L | l, D8 |
| S20 Reports & Exports (real PDF, CSV, XLSX) | L | m |
| S09 Indicators & Extraction Review | M | f, j6 |
| S17 Suspect Profiles | M | k |
| S12 Fraud Classification & MO | M | h |
| S04 / S04b Connector Hub and Detail | M | a1, a8, n |
| S19 Capability Matrix & Submission Readiness | M | a8, n, D1, D10, F |
| S16 Audit Log | S | j8 |
| S21 Security & Privacy | S | n, D9 |

---

## 3. Shared foundation (Days 1 to 2, built in parallel)

Decide the stack together first and write it here:

- React + TypeScript + Vite
- Tailwind CSS with shadcn/ui
- Zustand (state), TanStack Table (tables), Cytoscape.js or React Flow (graph), Recharts (charts), SheetJS (XLSX)
- In-memory mock store with a small `api/` layer of promise-returning functions (swap for a real backend later without changing screens)

| A builds | B builds |
|---|---|
| App shell: top bar, left nav, global kill switch, banners ("POC mode: simulated data", "AI paused"), role switcher | TypeScript types (the data model from spec Section 7) |
| Design tokens and the **badge set**: integration status, conversation status, data class, verification, match tier, SIMULATED | **Seed scenario** JSON (spec Section 9) and the in-memory store with selectors |
| Reusable chat components: message bubble, entity highlight, composer | Shared evidence pieces: **source-evidence drawer**, **layer toggle**, hash chip |
| Routing and deep links, for example `/conversations/:id?msg=:mid` | Hashing and export utilities (SHA-256 with `crypto.subtle`, CSV/XLSX/PDF helpers) |

**Ownership of the seed data:** B owns it. A asks for additions through pull requests, so the storyline stays consistent across screens (Telegram and WhatsApp phone match, shared UPI, location contradiction, surprise wallet).

### Event contract (agree on day 1)

The simulation emits events, and screens react to them.

| Event | Emitted when | Typical listeners |
|---|---|---|
| `message_received` | A simulated suspect message arrives | S08, S05, S01 |
| `ai_reply_drafted` / `ai_reply_sent` | Mock AI responds | S08, S14 |
| `indicator_extracted` | A message contains an identifier | S09, S08, S01 |
| `match_suggested` | Two accounts share an indicator | S11, S13, S01 |
| `approval_requested` | A scope change or risky step needs a human | S13, S06 |
| `action_blocked` | A guardrail stops an AI action | S15, S08, S16 |
| `alert_raised` | Connector error, escalation, urgent payment request | S13, S01 |
| `conversation_paused` / `resumed` / `taken_over` | Investigator control used | S08, S05, S16 |
| `export_created` | A report or evidence package is generated | S18, S20, S16 |

A owns the simulation engine that emits events. B's screens subscribe to them.

---

## 4. Timeline

Start date assumed: **21 Dec 2026**. Adjust the sprint lengths to your real hackathon date.

| Phase | A | B |
|---|---|---|
| **21 to 22 Dec** | Shell, tokens, badges, chat components | Types, seed data, store, drawer, layer toggle |
| **23 to 27 Dec** (abstract) | S08 first version (thread, entity highlights, pause and takeover, reasoning panel), S05 Inbox | S09 Indicators with source drawer, S11 graph with the exact-match edge, S18 hash-chain verify |
| **Sprint 1** | Simulation engine (timed messages, surprise injection), autonomy dial, blocked-action notice, S06, S13 | Suggestion queue (approve or reject), S17, S12, S04 Connector Hub states |
| **Sprint 2** | S03 wizard, S02, S03w, S01, S10 (layout-change and CAPTCHA states) | S20 reports and real exports, S19, S16, S21 |
| **Sprint 3** | S15, S14, S22 guided demo stepper | Cross-screen link checks, export hash display, polish |
| **Final week** | Rehearsal, **Reset demo** button, recorded backup video | Submission docs (readiness, sample report, known limitations), polish |

**Midpoint demo:** halfway through, run the full flow E2 to E5 together to catch seed-data and routing mismatches early.

---

## 5. Demo script ownership (E1 to E6)

| Demo | Screens | Owner |
|---|---|---|
| E1 Platform connectivity (status honesty, e-commerce sites) | S04, S19, S10 | B (connectors, matrix), A (web agent) |
| E2 Autonomous conversation reacting to unexpected info | S08 | A |
| E3 Extraction linked to original messages | S09, S08 highlights | B, with A for highlights |
| E4 Cross-platform match | S11 | B |
| E5 Pause, review findings, approve or reject association | S08 and S11 | A starts, B finishes |
| E6 Evidence and report export | S18, S20 | B |

S22 (guided demo stepper) is A's job, but it needs B's screens finished, so schedule that integration for the end.

---

## 6. Ticket list (copy into your board)

Each ticket lists its owner, size and acceptance criteria (AC). Tick them off as you go.

### A: Operations tickets

- [ ] **A-01 App shell**, S. Top bar (case switcher, search, kill switch, alerts bell, role switcher), left nav, banners. AC: kill switch pauses all conversations in the store and shows the banner.
- [ ] **A-02 Chat components**, M. Bubble with author chip, timestamp, message ID, delivery state, platform chip; entity highlight; composer. AC: every highlighted entity opens the source drawer.
- [ ] **A-03 S08 Conversation View**, L. Three panes, header controls, layer toggle, autonomy dial, intelligence checklist, next-best-question, contradiction alerts, blocked-action notice, escalation banner, Record tab. AC: pause, takeover, hand-back, stop and close all work and each logs an audit event.
- [ ] **A-04 Simulation engine**, M. Timed incoming messages, typing indicator, scripted AI replies, surprise injection (new wallet, OTP request, suspicion). AC: the surprise changes the checklist and the next question without repeating an old one.
- [ ] **A-05 S05 Unified Inbox**, M. Filters, grouping, bulk pause, preview. AC: counts match S01 counters.
- [ ] **A-06 S06 Engagement Approval**, M. Scope, contact mode (restricted by connector), risk checklist, approve or reject. AC: changing scope after approval creates a new approval request.
- [ ] **A-07 S13 Approvals & Alerts**, M. Two tabs, severity, acknowledge and snooze. AC: approving updates the related screens.
- [ ] **A-08 S03 Case Wizard + S02 + S03w**, M. Six-step wizard with validation, case list filters, workspace tabs. AC: cannot submit without a lead, an account and an objective.
- [ ] **A-09 S01 Command Center**, M. Attention queue, platform tiles, counters, activity feed, my cases. AC: all widgets update live from events.
- [ ] **A-10 S10 Web Agent Session Viewer**, L. Step timeline, page snapshots, detected elements, layout-change recovery, CAPTCHA stop-and-report. AC: both the adaptation and the stop state can be shown on cue.
- [ ] **A-11 S15 Policy & Guardrails**, M. Locked rules, configurable rules, rule test panel, blocked-action log, scope map. AC: typing an OTP request in the test panel shows it blocked.
- [ ] **A-12 S14 Agent Activity Monitor**, M. Four agent cards, hand-off view, decision log. AC: each agent action in S08 appears here too.
- [ ] **A-13 S22 Test Lab and guided demo**, M. Scenario picker, injection controls, stepper for E1 to E6, metrics, Reset demo. AC: the stepper completes the whole demo hands-free.

### B: Intelligence & Evidence tickets

- [ ] **B-01 Types and seed data**, M. Data model plus the full scenario. AC: seed includes every identifier type listed in REQ-f, both e-commerce sites and all connector states.
- [ ] **B-02 Store and api layer**, M. Selectors, mutation functions, event bus. AC: screens only use `api/`, never read raw fixtures.
- [ ] **B-03 Shared evidence components**, M. Source-evidence drawer, layer toggle, hash chip. AC: drawer works from any screen with highlight of the matching text.
- [ ] **B-04 S09 Indicators**, M. Table, filters, classification badges, accept, reject, edit (as annotation), merge, manual add. AC: edits never change the original value.
- [ ] **B-05 S11 Graph and correlation**, L. Graph with tiered edges, weak edges hidden by default, node inspector, cross-case panel, comparison view. AC: standing warning shown near every suggestion.
- [ ] **B-06 Suggestion queue**, M. "Why linked", approve, reject, needs more evidence. AC: decisions update the graph and the audit log.
- [ ] **B-07 S18 Evidence Vault**, L. Record viewer, hash chain, **real** verify, tamper demo, export package with hashes, certificate draft, failed-delivery tab. AC: verify fails after tampering and passes after reset.
- [ ] **B-08 S20 Reports & Exports**, L. Builder, nine required sections, live preview with evidence markers, real PDF, CSV and XLSX, lead-to-action drafts. AC: each export shows its file name, time and SHA-256.
- [ ] **B-09 S17 Profiles**, M. All REQ-k sections, per-field verification, "intelligence, not identification" notice. AC: every field opens the source drawer.
- [ ] **B-10 S12 Fraud Classification**, M. Category card, stage timeline, behaviour findings, playbook panel. AC: verification state is editable and logged.
- [ ] **B-11 S04 / S04b Connector Hub**, M. Six connector cards with the mock states (Connected, Restricted, Pending Approval, Error), standard function checklist, error log. AC: every mocked card shows SIMULATED.
- [ ] **B-12 S19 Capability Matrix and Submission Readiness**, M. Matrix, Section F checklist, known-limitations list. AC: "Live-demonstrated" reads **No** for all mocked connectors.
- [ ] **B-13 S16 Audit Log**, S. Filters, export, immutable look. AC: every control action from A's screens appears here.
- [ ] **B-14 S21 Security & Privacy**, S. Masked credentials, roles matrix, AI routing switch, redaction preview. AC: redaction preview masks phone, UPI and name tokens.

---

## 7. Working rules

- **Folder ownership:** each person owns the folders of their screens. Shared folders (`types/`, `store/`, `components/shared/`, `seed/`) change only by pull request reviewed by the other person.
- **Branches:** short-lived feature branches, merged to `main` at least daily so the two halves never drift.
- **Fifteen-minute sync** every day, plus a joint run-through of the demo flow at each phase end.
- **Definition of done for every screen:**
  - matches the spec section
  - uses the shared badge set
  - every AI-derived item opens the source drawer
  - mocked parts are labelled SIMULATED
  - keyboard reachable
  - survives **Reset demo**
- **Demo safety:** keep a recorded walkthrough video as a fallback, and the demo state must be restorable in one click.

---

## 8. Stretch features for whoever finishes early

**A (Operations):** safe link preview card, QR and OCR display in messages, language chip with translation pane, keyboard shortcuts, two-person approval flag, what-if scope simulator.

**B (Intelligence):** mock enrichment panel (domain age, IFSC check, wallet history summary), watchlist alerts, quality dashboard (unverified-item counts), case timeline, case-merge suggestions, standard JSON export.

---

## 9. Open items to settle on day 1

1. Final stack choices from Section 3.
2. Which person takes A and which takes B.
3. Repository and branch naming.
4. Real hackathon date, to resize the sprints.
5. Who writes which part of the abstract (suggested: A writes the problem, solution and UI sections; B writes the architecture, evidence design and limitations; both do the diagram and screenshots).
