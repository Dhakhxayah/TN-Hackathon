# Agentic AI Interactive Honeypot: Feature & UI Specification

**Purpose of this document:** a complete feature and screen specification for the investigator-facing application. The POC will be a **UI-only build with mocked data and mocked agent behaviour** (no backend). Everything in the problem statement (sections B to F) is traced to a screen or feature below, so nothing required is missed.

**How to use it:** build the screens in Section 6 using the mock data in Section 9, then use Section 11 (enhancement backlog) to decide what extra features make the investigator's life easier.

---

## 0. Ground rules for the mock POC (read first)

These come straight from the problem statement's key conditions, and judges will check them.

| # | Rule | UI consequence |
|---|------|----------------|
| R1 | Simulated interfaces must **not** be presented as completed live integrations (Condition D1, D10). | Every mocked connector carries a visible **SIMULATED** badge. A global banner reads "POC mode: simulated data". The Capability Matrix (S19) has a column "Live-demonstrated" that says **No** for everything mocked. |
| R2 | An integration lacking credentials, permissions or API support must not be marked operational (D10). | Mock at least one connector in each of the states Restricted, Pending Approval and Error, with a clear reason. |
| R3 | No contacting real suspects, no password/OTP solicitation, no payment execution, no CAPTCHA bypass (D3, D5, D6). | Policy Engine (S15) shows these as locked, non-editable rules, and the "blocked action" log shows them firing. |
| R4 | AI observations and account associations are **leads, not conclusions** (D7, G, K). | Every AI-derived item shows an "AI lead, unverified" tag until an investigator accepts it. Correlation UI carries the standing warning: *"A shared indicator does not mean the accounts belong to the same person."* |
| R5 | Original records stay separate from AI summaries and annotations (D8, L). | A persistent **layer toggle** (Original / AI summary / Investigator annotations) wherever messages or evidence appear. Original records are read-only. |
| R6 | Initial engagement needs investigator approval; anything out of scope needs fresh authorization (D4, J). | Approval gate screen (S06) and an approvals inbox (S13). The AI never sends the first message unless the engagement is approved. |
| R7 | Sensitive data is protected, with limits on third-party AI processing (D9, N). | Settings show role-based access, masked credentials, and an AI-routing switch (local vs external model) with a PII-redaction preview. |

---

## 1. Product summary

An investigator-supervised, multi-platform AI engagement and intelligence workspace. An investigator creates a case, approves an engagement and sets a scope. AI agents then manage the approved conversation across connected platforms (Telegram, WhatsApp, Messenger, Instagram, X, e-commerce sites), extract identifiers with source evidence, correlate them across conversations and cases, classify the fraud modus operandi, build evidence-linked profiles and produce reports. Everything is logged, hashed and under investigator control.

### Hackathon end goal

An investigator can complete one fictional fraud case in a frontend-only demo. They create the case, approve the engagement scope, pause or take over a simulated conversation, trace an extracted indicator to its original message, approve or reject a suggested cross-platform association, and export the evidence-linked report and structured records with verifiable SHA-256 hashes.

The [acceptance checklist](#13-acceptance-checklist-poc-is-done-when) covers the full proof of concept. Every connector in this build is labelled **SIMULATED**. Live connectivity is a later milestone.

### Personas / roles

| Role | Can do | Cannot do |
|------|--------|-----------|
| **Investigator** | Create cases, request and approve engagements within their authority, converse, take over, review, verify, export | Change policy rules, view audit settings of other units |
| **Supervisor / Approver** | Approve scope changes and out-of-scope actions, approve high-risk steps (two-person rule), reassign cases | Edit original evidence |
| **Analyst** | Review correlations, edit profiles, build reports | Send messages to suspects |
| **Admin / Auditor** | Manage connectors, credentials, users, AI routing, export audit log | Edit or delete evidence records |

The POC needs a **role switcher** (top bar, mock) so judges can see different views.

---

## 2. Requirement traceability (nothing missed)

Requirement codes follow the problem statement's lettering (REQ-a ... REQ-n, then C outputs, D conditions, E demos, F submission).

### 2.1 Section B capabilities

| Req | What the problem statement requires | Screen(s) / feature |
|-----|--------------------------------------|---------------------|
| REQ-a1 | Connect and manage authorized communication accounts | S04 Connector Hub, S04b Connector Detail |
| REQ-a2 | Receive incoming messages from connected platforms | S08 Conversation View (inbound bubbles), S05 Unified Inbox |
| REQ-a3 | Send AI replies via the same platform, where permitted | S08 (outbound bubbles, delivery state), permission flag in S04b |
| REQ-a4 | Identify originating platform and conversation | Platform chip + conversation ID on every message and list row |
| REQ-a5 | Separate conversation histories per account | S08 account filter, S05 grouping by account |
| REQ-a6 | Manage multiple approved conversations | S05 Unified Inbox (multi-select, filters, bulk pause) |
| REQ-a7 | Detect and record incoming links, contacts, other info | S08 highlighted entities, S09 Indicators table |
| REQ-a8 | Report connection failures, permission limits, unsupported operations | S04 status chips, S04b error log, S19 Capability Matrix, toast and alert feed |
| REQ-b1 to b10 | E-commerce: controlled browser, seller/contact discovery, widgets/forms, navigation, send/receive, understand listings, adapt to layout, record pages, no hard-coded site scripts, stop on CAPTCHA/auth | S10 Web Agent Session Viewer |
| REQ-c1 | Case with reference, category, profile/identifier, phone/handle, URL, background, prior references | S02 Case List, S03 Case Creation Wizard |
| REQ-c2 | Select accounts to engage, approve objective, define scope | S03 step 4, S06 Engagement Approval |
| REQ-c3 | Outbound only where permitted, else process incoming only | S06 "contact mode" selector auto-restricted by connector capability |
| REQ-d1 to d7 | Autonomous conversation: understand context, contextual replies, investigative questions, adapt to new info/contradictions, continuity, no repeated questions, pause/escalate | S08 AI Reasoning panel (planner, checklist, contradiction flags, escalation banner) |
| REQ-d-scope | Must not expand to other accounts or unapproved activity | S15 Policy Engine, S08 "blocked action" inline notices |
| REQ-e | Multi-agent: Conversation, Extraction, Correlation, Profiling/Reporting | S14 Agent Activity Monitor, agent attribution tags on every AI action |
| REQ-f | Extract names, phones, emails, usernames/URLs, Telegram/WhatsApp IDs, UPI, bank accounts, wallets, domains, locations, associates, products/schemes, other IDs; keep source message; classify observed / unverified claim / AI inference | S09 Indicators, source-message drawer, classification badges |
| REQ-g | Cross-platform correlation; exact vs weak; never conclude same individual | S11 Intelligence Graph & Correlation (match tiers, suggestion queue) |
| REQ-h | Fraud pattern analysis with evidence and investigator verification | S12 Fraud Classification & MO |
| REQ-i | Unified dashboard with connected platforms, statuses, conversations, messages, AI actions, indicators, related accounts, alerts, approvals; open, review, intervene, stop | S01 Command Center, S05 Inbox, S13 Approvals & Alerts |
| REQ-j1 to j8 | Approval before engagement, objectives and limits, autonomy within bounds, manual takeover, immediate pause/terminate, review/correct extractions, approve/reject relationships, audit logging; fresh authorization for out-of-scope | S06, S08 controls, S09, S11, S16 Audit Log, S15 |
| REQ-k | Evidence-linked profile per suspicious account | S17 Suspect Profiles |
| REQ-l | Evidence preservation fields incl. SHA-256 of exports; originals distinct from AI layers; failed deliveries logged | S18 Evidence Vault |
| REQ-m | Reports (PDF), structured intelligence (CSV/XLSX) | S20 Reports & Exports |
| REQ-n | Common integration architecture, standard functions, independence from platform APIs, secure credentials, external data transmission controls | S04b (standard function checklist per connector), S19, S21 Security & Privacy |

### 2.2 Section C expected outputs (consolidated record)

Each field must be visible in the **Consolidated Record** view (S08 tab "Record" and exportable in S20).

| Field | Where shown |
|-------|-------------|
| Case Reference | Case header everywhere |
| Platform | Platform chip |
| Account Identifier | Conversation header, S17 |
| Integration Status (Connected / Restricted / Pending Approval / Error) | S04, S08 header |
| Conversation Status (Active / Paused / Completed / Failed) | S05, S08 header |
| Conversation History | S08 thread |
| AI Actions | S08 "AI actions" tab, S14 |
| Extracted Identifiers | S09 |
| Associated Accounts | S11, S17 |
| Fraud Classification | S12 |
| Behavioural Findings | S12, S17 |
| Identity Information (with verification status) | S17 |
| Evidence Reference | Source links everywhere, S18 |
| AI Assessment (findings and reasons) | S08 reasoning panel, S12, S17 |
| Human Verification (Pending / Accepted / Rejected) | Every AI-derived item |
| Investigator Remarks | Notes layer, S08, S17 |
| Report Export (PDF / CSV / XLSX) | S20 |

### 2.3 Section D conditions

| Cond. | Handled by |
|-------|-----------|
| D1 Real integration is core; simulations not shown as live | R1, S19 |
| D2 Authorized accounts, platform restrictions respected | S04b permission and window rules display |
| D3 Test accounts only in demo | Demo banner, S22 Test Lab |
| D4 Approval first; autonomy within boundaries | S06, S08 autonomy dial |
| D5 No bypass of auth/CAPTCHA/rate limits/permissions | S10 stop-and-report, S15 locked rules |
| D6 No passwords/OTP, no malicious content, no transactions | S15 locked rules, blocked-action log |
| D7 AI leads need original records and verification | R4, source drawer everywhere |
| D8 Originals separate from AI layers | R5 layer toggle |
| D9 Access control, secure storage, third-party AI limits | S21 |
| D10 Report unavailable integrations honestly | R2, S04, S19 |

### 2.4 Section E demonstrations (see S22 guided demo script)

| Demo | Covered by |
|------|-----------|
| E1 Live connectivity (2 platforms, 2 e-commerce sites; rest as connector docs and status) | S04, S10, S19 (mocked in POC, clearly labelled) |
| E2 Autonomous conversation reacting to unexpected info | S08 + scripted scenario in Section 9 |
| E3 Extraction linked to original messages | S09 |
| E4 Cross-platform match | S11 |
| E5 Pause, review findings, approve/reject association | S08, S11 |
| E6 Export of conversation record, indicators, evidence-linked report | S18, S20 |

### 2.5 Section F submission (see S19 "Submission Readiness" tab)

Working app and source, install instructions, connectors and integration docs, APIs and permissions list, evidence of live integrations, demo accounts, sample records, example report, known limitations. The POC includes a **Submission Readiness** checklist that lists each item with status (Done / In progress / Pending access).

---

## 3. Global UI elements

### 3.1 Layout
- **Top bar:** logo, case switcher (dropdown with recent cases), global search / command palette (`Ctrl+K`), **Global Kill Switch** ("Pause all AI", red, always visible), alerts bell with count, pending-approvals count, role switcher (mock), user menu.
- **Left nav:** Command Center, Cases, Inbox, Integrations, Intelligence Graph, Indicators, Fraud Analysis, Profiles, Evidence Vault, Reports, Approvals & Alerts, Audit Log, Policy, Test Lab, Settings.
- **Banners (stackable):** "POC mode: simulated data" (always), "AI paused globally" (when kill switch used).
- **Layout width:** desktop-first (1440 px), usable at 1280 px, tablet-friendly for approvals. Light and dark theme.

### 3.2 Standard badges (use one component set everywhere)

| Type | Values | Colour hint |
|------|--------|-------------|
| Integration status | Connected, Restricted, Pending Approval, Error | green, amber, blue, red |
| Conversation status | Active, Paused, Completed, Failed | green, amber, grey, red |
| Engagement approval | Draft, Awaiting approval, Approved, Rejected, Expired | |
| Data class (extraction) | **Observed identifier**, **Unverified claim**, **AI inference** | solid, outlined, dashed |
| Verification | Pending, Accepted, Rejected | |
| Match tier | **Exact** (strong), **Probable** (medium), **Weak** (similarity only) | |
| Author type | Suspect, AI (agent name), Investigator, System | |
| Mode | SIMULATED (POC) | purple, always on mocked connectors |

### 3.3 Autonomy dial (per conversation)
Three modes, shown as a segmented control in S06 and S08:
1. **Suggest:** AI drafts, the investigator sends.
2. **Supervised:** AI sends, but each outbound message waits N seconds in a "cancel window" and risky ones need approval.
3. **Autonomous (within scope):** AI sends and the investigator monitors.

### 3.4 Source-evidence drawer (reusable)
Clicking any extracted item, classification, profile field or correlation opens a right-side drawer showing the **original message(s)** that support it, with the matching text highlighted, platform, message ID, timestamp and hash. This is the heart of "evidence-linked" and must work from every screen.

### 3.5 Layer toggle (reusable)
Segmented control: **Original** (read-only) | **AI layer** (summaries, inferences) | **Annotations** (investigator notes, corrections). Original is the default and cannot be edited.

---

## 4. Navigation map

```
Command Center (S01)
├─ Cases (S02) ─ Case Wizard (S03) ─ Case Workspace (S03w)
│    └─ tabs: Overview · Accounts · Conversations · Indicators · Graph · Fraud · Profiles · Evidence · Reports · Notes
├─ Inbox (S05)
│    └─ Conversation View (S08)  ·  Web Agent Session (S10)
├─ Integrations (S04) ─ Connector Detail (S04b)
├─ Engagement Approval (S06)
├─ Indicators (S09) · Intelligence Graph (S11) · Fraud Analysis (S12)
├─ Profiles (S17) · Evidence Vault (S18) · Reports (S20)
├─ Approvals & Alerts (S13) · Agent Monitor (S14)
├─ Policy & Guardrails (S15) · Audit Log (S16)
├─ Capability & Submission Readiness (S19)
├─ Security & Privacy (S21) · Settings
└─ Test Lab / Guided Demo (S22)
```

---

## 5. Cross-cutting behaviours

- **Every AI action** (reply drafted, reply sent, question chosen, indicator extracted, link suggested, classification made, action blocked) is an *event* with: id, timestamp, agent, case, conversation, summary, reasoning, linked evidence ids. These events feed S08, S14 and S16.
- **Every correction** by an investigator creates an annotation layer entry. It never overwrites the original or the AI output.
- **Real-time feel:** mocked conversations simulate typing indicators, delivery ticks and incoming messages on a timer so the POC feels live.
- **Undo window:** AI outbound in Supervised mode shows a 10-second countdown with Cancel.
- **Everything searchable:** global search finds identifiers, accounts, messages, cases.

---

## 6. Screen specifications

### S01 Command Center (home dashboard) *(REQ-i)*

**Goal:** one glance at what needs attention.

Widgets:
1. **Attention queue** (top): pending approvals, escalated conversations (AI asks for human), connector errors, new cross-case matches, "golden-hour" money-movement alerts. Each row has a one-click action.
2. **Connected platforms strip:** one tile per platform (Messenger, Instagram, WhatsApp, Telegram, X, E-commerce) with status chip, account count, last-activity time, SIMULATED badge.
3. **Conversation counters:** Active, Paused, Completed, Failed (clickable, filters S05).
4. **Live activity feed:** latest incoming messages, AI actions, extractions (auto-scroll, pausable).
5. **Fresh indicators:** last extracted identifiers with class badges and verification state.
6. **Cross-case matches:** new exact/probable matches awaiting decision.
7. **My cases:** progress card per case (objectives met, identifiers found, open questions).
8. **Metrics (small):** identifiers extracted today, average turns to first identifier, human-takeover rate (data from the simulator).

Actions: open case, open conversation, approve/reject inline, global pause.

### S02 Case List *(REQ-c1)*
- Table: Case Ref, Category, Status, Lead Investigator, Platforms involved, # conversations, # indicators, last activity, priority.
- Filters: status, category, platform, investigator, date, "has pending approval".
- Actions: New Case, bulk assign, export list.
- Row click opens the Case Workspace.

### S03 Case Creation Wizard *(REQ-c1, c2, c3)*

Steps:
1. **Case basics:** case/complaint reference, complaint date, suspected cybercrime category (dropdown: Investment/trading fraud, Fake employment/recruitment, Task-based scam, Fraudulent e-commerce, Customer-care impersonation, Loan/financial-service fraud, Other online financial fraud), priority, lead investigator, unit.
2. **Suspect leads:** repeatable lead cards. Fields: platform, social profile URL or messaging identifier, phone number, username/handle, website URL (where applicable), notes. Button "Add another lead".
3. **Background and references:** free-text background, upload of complaint documents/screenshots (mock), previous complaint IDs and intelligence references (tag input with "found in system" auto-check mock; shows a preview if the reference matches an existing case).
4. **Accounts and scope:** choose which **connected accounts** (from S04) will engage which lead. For each lead choose **contact mode**, restricted by what the connector permits:
   - *Initiate* (only if the connector permits outbound contact), or
   - *Inbound only* (process permitted incoming conversations; no attempt to bypass platform restrictions).
5. **Objective and limits:** engagement objective (preset library plus custom, e.g. "Obtain payment identifier", "Identify linked website", "Confirm contact number"), permitted topics, forbidden topics, max messages, max duration, allowed domains (for web agent), working hours, escalation triggers (e.g. "suspect asks for OTP", "suspect becomes suspicious", "new account suggested").
6. **Review and submit for approval:** summary with all of the above. Submit sends to approver (S06) or self-approve if the role allows.

Validation: cannot submit without at least one lead, one connected account, one objective.

### S03w Case Workspace
Header: case ref, category, status, lead, priority, autonomy summary, "Pause all conversations in this case" button.
Tabs: Overview (timeline, objectives progress, open questions), Accounts, Conversations, Indicators, Graph, Fraud, Profiles, Evidence, Reports, Notes (annotation layer).

### S04 Connector Hub *(REQ-a1, a8, n)*
Grid of connector cards for: **Facebook Messenger, Instagram DM, WhatsApp, Telegram, X (Twitter), E-commerce Web Agent**, plus an "Add connector" card (extensibility, REQ-n).

Each card shows: logo, status chip, SIMULATED/LIVE badge, number of connected accounts, last event, supported functions icons, outstanding requirement (e.g. "Awaiting Meta app review"), and **Connect account** button.

Mock states to include:

| Connector | Mock state | Reason shown |
|-----------|-----------|--------------|
| Telegram | Connected (SIMULATED) | Bot account, inbound-first |
| WhatsApp | Connected (SIMULATED) | Cloud API test number, reply window rules |
| Messenger | Pending Approval | App review pending |
| Instagram | Restricted | Messaging only inside reply window, professional account required |
| X | Error | API access tier does not include DMs / token missing |
| E-commerce | Connected (SIMULATED) | Test sites only, CAPTCHA stops |

### S04b Connector Detail *(REQ-a1, a8, n)*
Tabs:
- **Overview:** status, auth method, account(s), last heartbeat, delivery success rate.
- **Standard functions checklist** (the common integration interface, REQ-n): Account connection & authentication, Receive messages, Send permitted messages, Retrieve history (where authorized), Monitor delivery/connection status, Handle attachments (where supported), Report platform restrictions and errors. Each is shown as Supported / Limited / Unsupported with a short note.
- **Permissions and limits:** e.g. reply windows, outbound restrictions, rate limits (display only, never bypassed).
- **Accounts:** table of connected accounts with status, assigned cases, **Disconnect**, **Re-authenticate**. Credentials are always masked.
- **Error and failure log:** timestamped platform errors, failed deliveries, permission denials (also feeds evidence logs).
- **Documentation:** link to integration notes and outstanding access requirements.

### S05 Unified Inbox / Conversation List *(REQ-a5, a6, i)*
- Left filter rail: case, platform, account, status, assigned investigator, escalated only, unread, has new identifier, has pending approval.
- List rows: platform icon, counterpart identifier, case ref, status chip, last message preview, unread count, autonomy mode icon, indicator count, risk or urgency tag.
- Bulk actions: pause selected, assign, change autonomy mode, export.
- Group-by options: platform, account, case.
- Preview pane on hover or select, "Open" goes to S08.

### S06 Engagement Approval *(REQ-c2, j1, j2)*
Approver-facing screen, also shown as a modal before first engagement.

Contents:
- Case summary and lead details.
- Proposed **account to use**, **contact mode** (Initiate / Inbound only), **platform permission check** (green, amber or red per rule).
- **Objective, scope, limits** (editable by approver).
- **Persona/profile of the engaging account** (display name, backstory limits). Include a fixed disclaimer line: "Persona must not impersonate real persons or solicit credentials."
- **Autonomy mode** selector (Suggest / Supervised / Autonomous) and "AI may send first message: Yes/No".
- **Risk checklist** (auto-computed): out-of-scope risk, platform ToS notes, data-sharing with external AI (Yes/No).
- Buttons: Approve, Approve with changes, Reject (reason required), Request more info.
- After approval, a signed approval record (user, time, hash) appears in the audit log.

Rule: any change to objective, account, platform, or allowed domains after approval creates a **new approval request** (REQ-j "fresh authorization").

### S08 Conversation View *(REQ-a2 to a7, d, j3 to j6)* ← **most important screen**

Three-pane layout:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Header: [Telegram] @profit_guru_official · CASE-… · Status ● Active         │
│ Integration: Connected (SIM) · Autonomy [Suggest|Supervised|Autonomous]     │
│ [Pause] [Take over] [Stop & Close] [Escalate] [Export]       Layer: ◉ Orig  │
├───────────────┬──────────────────────────────────┬──────────────────────────┤
│ LEFT          │ CENTER: Thread                   │ RIGHT: AI Reasoning       │
│ Conversation  │ messages with author chips,      │ Tabs: Planner · Findings  │
│ context       │ timestamps, message IDs, delivery│ · Indicators · Actions    │
│ - Case & lead │ ticks, highlighted entities,     │                           │
│ - Objective   │ link cards, attachment chips     │ Intelligence checklist    │
│ - Scope/limits│                                  │ ☑ Phone ☑ UPI ☐ Wallet   │
│ - Budget used │ AI draft box (Suggest mode)      │ ☐ Website ☐ Name          │
│ - Account     │ [Edit] [Send] [Regenerate]       │                           │
│ - Related     │                                  │ Next best question + why  │
│   convos      │ Manual compose (when taken over) │ Contradiction alerts      │
│               │                                  │ Blocked-action notices    │
└───────────────┴──────────────────────────────────┴──────────────────────────┘
```

**Header controls**
- **Pause / Resume:** immediate. The AI stops generating and sending; the status chip turns Paused; an audit event is logged.
- **Take over:** AI is locked out, the composer becomes manual, a banner reads "You are in control". **Hand back to AI** button (with re-confirmation of scope).
- **Stop & Close:** terminates automated engagement; asks for reason and marks Completed.
- **Escalate / Request supervisor:** sends to approvals.
- **Autonomy dial:** Suggest, Supervised, Autonomous.
- **Layer toggle** (Original, AI layer, Annotations).

**Thread (center)**
- Each message bubble shows: author chip (Suspect / AI-Conversation Agent / Investigator), timestamp, **message ID** (where provided), delivery state (queued, sent, delivered, read, **failed**), platform chip.
- **Entity highlighting:** phone numbers, UPI IDs, emails, URLs, wallet addresses, names, locations are underlined with a class colour. Hover shows type and class (Observed / Claim / Inference). Click opens the source drawer and the indicator.
- **Link cards:** detected URLs render as safe preview cards (domain, age, "not opened") with an action "Open in sandbox viewer" (mock). Links are never auto-opened.
- **Attachments:** chips with file name, type, hash, "preview" (mock). Images show OCR text (mock) with extracted identifiers (e.g. from a QR or screenshot).
- **Failed delivery:** red inline notice with the platform error, retry (if allowed) and a link to the log.
- **Suggest mode composer:** shows the AI draft with its rationale, plus Edit, Send, Regenerate (3 alternatives), Discard.
- **Supervised mode:** outbound AI message appears as "Sending in 10 s" with Cancel and Edit.
- **Typing and presence simulation** for the suspect side.

**Right pane: AI Reasoning**
1. **Planner tab:**
   - **Intelligence checklist:** "known vs missing" for the case objective (name, phone, UPI, bank account, wallet, website, email, location, associates). Known items show source links, missing items show priority.
   - **Next best question:** proposed question, why it was chosen, expected information gain, and "already asked" guard that lists similar earlier questions.
   - **Strategy note:** e.g. "Suspect introduced a new wallet; ask for network and purpose without suggesting a transfer."
2. **Findings tab:** significant statements, contradictions (e.g. "Claimed Mumbai on 12 Dec, Dubai on 14 Dec" with both messages linked), repeated narratives, unusual payment requests, stage in the scam playbook.
3. **Indicators tab:** extractions from this conversation (compact version of S09).
4. **Actions tab:** chronological AI actions with agent name and reasoning (also in S14).
5. **Guardrail notices:** inline "Blocked: AI attempted to request an OTP. Action prevented by policy P-03" with the draft shown struck out.
6. **Escalation banner:** when the AI needs a human: reason (e.g. "Suspect asked the account to click a link", "Out-of-scope account mentioned", "Suspect appears to doubt the persona"), with Take over / Approve step / Ignore.

**Left pane context:** case and lead details, approved objective, scope, limits with **budget meters** (messages used / allowed, time used / allowed), engaging account, related conversations (same suspect on other platforms, cross-case hits).

**Record tab** (Section C consolidated record): all expected-output fields for this conversation in one view with Export.

### S09 Indicators & Extraction Review *(REQ-f, j6)*
Table view of all extracted items across the case (or all cases).

Columns: Type, Value (normalized), Raw text as seen, Class (Observed / Unverified claim / AI inference), Confidence, Source message (link), Platform, First seen, Last seen, Occurrences, **Verification** (Pending / Accepted / Rejected), Cross-matches (count), Enrichment (read-only checks, S-enh).

Types to support (all required): names/aliases, phone numbers, email addresses, social usernames and profile URLs, Telegram or WhatsApp IDs, UPI IDs and other payment identifiers, bank account details voluntarily shared, cryptocurrency wallet addresses, website URLs and domain names, claimed geographical locations, associated persons/accounts/organisations, products/services/financial schemes advertised, other digital identifiers.

Interactions:
- Filter by type, class, verification, platform, conversation, "needs review".
- Select a row opens the **source drawer** (original message highlighted).
- **Review actions:** Accept, Reject, Edit value (creates an annotation, original kept), Merge duplicates, Reclassify class (e.g. Claim to Observed), Add missing indicator manually (from a highlighted text selection in S08).
- Bulk accept or reject.
- Export selection to CSV or XLSX.

**Definitions shown in a help tooltip:**
- *Observed identifier:* appears directly in a message or captured page.
- *Unverified claim:* stated by the account but not independently confirmed.
- *AI inference:* derived by the AI, supported by cited evidence, never treated as fact.

### S10 Web Agent Session Viewer *(REQ-b1 to b10)*
For e-commerce conversations.

Layout: left timeline of agent steps, center browser frame (mock screenshot sequence), right panel with detected elements and conversation.

- **Session header:** target URL, approved domain list, state (Running / Paused / Stopped: needs human / Completed), controls Pause, Take over, Stop.
- **Step timeline:** each step shows an action and reasoning (e.g. "Identified 'Contact seller' link in the footer", "Detected chat widget (iframe)", "Enquiry form found: 3 fields"), timestamp, and a captured **page snapshot** with URL and hash.
- **Detected elements panel:** categories Product pages, Seller/contact pages, Chat widgets, Enquiry forms, Seller communication options, each with confidence and a highlight overlay on the screenshot.
- **Page understanding card:** product description summary, seller information, listed contact details, payment methods advertised, claims of the site.
- **Adaptation demo:** "Layout changed" notice with how the agent re-located the element (before/after thumbnails). This shows REQ-b7 and b9.
- **Stop and report state:** if CAPTCHA, login wall or unsupported auth appears, the session halts with a red card: "Stopped: CAPTCHA detected. Bypass is not permitted. Needs investigator decision," with options Mark limitation, Take over manually, Close.
- **Interaction log:** webpages and interactions associated with the conversation (REQ-b8), exportable into the Evidence Vault.
- Conversation thread with the seller is embedded (same bubble components as S08).

### S11 Intelligence Graph & Correlation *(REQ-g, j7)*

Layout: graph canvas (center), filters and legend (left), details and decision panel (right), suggestion queue (bottom or tab).

- **Graph:** nodes are accounts, phones, emails, UPI IDs, wallets, domains, names, cases. Edges are labelled by match type. Node colours by type, icon by platform. Click to inspect, double-click to expand neighbours, lasso to select.
- **Edge styling by tier:**
  - **Exact** (solid, thick): identical normalized identifier (same phone on Telegram and WhatsApp, same UPI on Instagram and an e-commerce site, same wallet across cases).
  - **Probable** (solid, thin): shared domain or hosting infrastructure, repeated email pattern.
  - **Weak** (dashed): similar narrative, similar naming, similar fraud script. Weak edges are **hidden by default** with a toggle.
- **Suggested relationships queue** (REQ-j7): each card shows the two accounts, the shared indicator(s), tier, a "**Why linked**" explanation citing the source messages, and the fixed warning: *"Shared indicator ≠ same individual."* Actions: **Approve link**, **Reject link**, **Needs more evidence** (adds a task). Decisions are audit-logged and are reflected in the graph, with rejected links hidden but retained in history.
- **Examples to support (from the problem statement):** same phone on Telegram and WhatsApp; Instagram account and e-commerce site sharing a payment identifier; multiple accounts referring to a common website; repeated email/UPI/wallet across different cases; similar fraud narratives with common infrastructure; **conflicting information from the same account** (shown as a "Contradiction" edge or badge).
- **Cross-case panel:** matches against other cases and "existing intelligence records" (mock: Suspect Registry-style list, prior complaints), always labelled by source.
- **Compare accounts side by side:** two-column view of identifiers, narratives and timeline overlap.

### S12 Fraud Classification & Modus Operandi *(REQ-h)*
- **Classification card per account/conversation:** suggested category (Investment/trading, Fake recruitment, Task-based, Fraudulent e-commerce, Customer-care impersonation, Loan/financial-service, Other), confidence, **supporting messages** (links), verification state (Pending / Accepted / Rejected / Reclassified) and an investigator comment box.
- **Stage detector:** timeline of the scam playbook stage (e.g. Hook, Trust-building, Task/Investment, Payment pressure, Cash-out / "fee" demands). The current stage is highlighted.
- **Behaviour findings:** list of repeated narratives, unusual payment requests, changes in claims, pressure tactics, each with evidence link.
- **Playbook library** (side panel): known pattern descriptions (for example digital-arrest style impersonation, task scams, trading apps, fake loan apps, customer-care impersonation) with match percentage, for investigator reference. Shown as *reference patterns*, not findings.
- All classifications remain subject to verification (R4).

### S13 Approvals & Alerts *(REQ-i, j)*
Two tabs:
- **Pending approvals:** engagement requests, scope changes, out-of-scope actions the AI wants to take, AI-proposed account contact, hand-back to AI, suggested relationships. Each shows context, risk checklist and Approve / Reject / Modify. Two-person approval flag for high-risk items.
- **Alerts:** connector failures, permission limitations, failed deliveries, escalations, new exact matches, urgent payment-request detected, suspect appears to suspect a bot. Severity, acknowledge, snooze, link to the item.

### S14 Agent Activity Monitor *(REQ-e)*
Shows the four agents and how they exchange information.
- **Agent cards:** Conversation Management, Information Extraction, Intelligence Correlation, Profiling & Reporting. Each shows status (Idle, Working, Waiting for human), current task, tasks completed, average latency (mock).
- **Message-passing view:** a live flow diagram showing hand-offs ("Conversation → Extraction: message #41", "Extraction → Correlation: UPI tradepro88@ybl", "Correlation → Profiling: exact match M-007").
- **Decision log:** each agent decision with reasoning and linked evidence (filter by agent).
- **Guardrail interceptions** counter.

### S15 Policy & Guardrails *(REQ-j2, d-scope, D5, D6)*
- **Locked rules** (non-editable, shown with a lock icon): no OTP or password solicitation, no financial transactions, no CAPTCHA/authentication bypass, no rate-limit or permission bypass, no contacting accounts outside scope, no malicious links or files, no impersonation of real persons.
- **Configurable rules** (per case/unit): allowed topics, forbidden topics, message limits, working hours, escalation triggers, allowed domains, language.
- **Rule test panel:** type a candidate AI message and see which rules trip (demo of the checker).
- **Blocked-action log:** timestamp, conversation, drafted action, rule triggered, outcome (blocked / sent for approval).
- **Scope map:** list of accounts and domains currently in scope per case, and anything the AI has *mentioned* but cannot contact without fresh authorization.

### S16 Audit Log *(REQ-j8)*
Immutable chronological log of AI and investigator actions: who/what, action, target, time, before/after, reason, linked record, hash. Filters by actor, action type, case, date. Export (CSV/PDF). Entries show lock icon. Includes approval signatures, pauses, takeovers, kill-switch use, verification decisions, export events, login events.

### S17 Suspect Account Profiles *(REQ-k)*
Auto-generated, **evidence-linked** profile per suspicious account. Each field has a source link and verification state.

Sections:
- **Header:** platform, account identifier, case, profile status, "Investigative intelligence, not identification of an individual" notice.
- **Identifiers:** platform and account IDs, disclosed names and aliases, contact identifiers (phone, email), financial identifiers (UPI, bank, wallet).
- **Associations:** associated websites and accounts, cross-platform matches (with tier), cross-case matches.
- **Claimed locations** (labelled as claims).
- **Possible fraud type / modus operandi** with stage and evidence.
- **Significant conversation findings.**
- **Contradictions and unresolved questions** (open questions become tasks for the next engagement).
- **Evidence references:** list of source messages and pages with hashes.
- **Verification status** per field, and an overall profile status (Draft, Under review, Verified).
- Actions: edit via annotation, accept/reject fields, export profile PDF, add to report, compare with another profile.

### S18 Evidence Vault *(REQ-l)*
- **Evidence list:** per conversation / web session: case reference, platform, account or conversation identifier, message count, date range, export time, SHA-256 of the latest export, integrity status (Verified / Not verified / **Tamper detected**).
- **Record viewer:** incoming and outgoing messages with message IDs, timestamps, attachment references, AI actions, investigator interventions, website URL and interaction details where applicable. **Layer toggle** keeps originals distinct from AI summaries and annotations.
- **Hash chain panel:** each record shows its hash and the previous hash. **Verify integrity** button recomputes the chain in the browser and shows pass or fail. A demo-only **Simulate tampering** button alters one record in memory to show verification failing.
- **Failed deliveries and platform errors:** dedicated tab, also exportable.
- **Export package builder:** choose conversations, include layers, formats (JSON / PDF / CSV), generate bundle. After export, display file name, **export time** and **SHA-256 of each exported file**, and a downloadable manifest. (The POC should compute these hashes for real in the browser.)
- **Evidence certificate draft:** auto-filled template for electronic-record certification (e.g. Section 63 BSA style). Show the note "Draft template: requires legal review before use".
- **Chain of custody log:** who exported, when, to whom.

### S19 Capability Matrix & Submission Readiness *(REQ-a8, n, D1, D10, F)*
Tab 1, **Capability Matrix:** rows are platforms, columns are standard functions (connect, receive, send, history, delivery status, attachments, error reporting) plus **Implemented / Live-demonstrated / Outstanding requirement**. In the POC, "Live-demonstrated" is **No** everywhere, with notes on what access would make it Yes.
Tab 2, **Submission Readiness:** the nine Section F items as a checklist (working app and source, install instructions, connectors and docs, APIs/permissions/services list, evidence of live integrations, demo accounts, sample records, example report, known limitations) with status and owner, plus links to generated artefacts.
Tab 3, **Known limitations:** editable list (platform windows, API tiers, CAPTCHA stops, language coverage, etc.).

### S20 Reports & Exports *(REQ-m)*
- **Report builder:** choose case, select sections, choose which accounts and conversations to include, include or exclude unverified items (default: include, clearly marked).
- **Report sections (all required):** Case information; Platforms and accounts involved; Conversation summary and timeline; Extracted investigative identifiers; Correlated accounts and shared indicators; Suggested fraud classifications; Supporting messages and evidence references; Unverified information requiring further examination; Recommended investigative follow-up.
- **Live preview** (paginated), with evidence reference markers [E-023] that open the source drawer.
- **Export:** **PDF** (report), **CSV / XLSX** (structured intelligence: identifiers, accounts, matches, classifications, consolidated record from Section C). Show file size, export time, SHA-256.
- **Lead-to-action drafts** (draft only, never auto-sent): bank freeze/inquiry request, platform takedown/notice request, telecom/number inquiry, link to existing portal references. Each draft cites the supporting identifiers and evidence.
- **Report history** with versions and who approved.
- **Example report** template included for the submission.

### S21 Security & Privacy *(REQ-n, D9)*
- **Credential vault view:** masked tokens per connector, last rotated, "reveal" disabled, rotate and revoke actions (mock), who can access.
- **Access control:** roles, users, permissions matrix, per-case access (need-to-know), session timeout.
- **AI routing and external data transmission controls:** switch per case: *External AI (cloud)* / *Local AI (on-prem)* / *Disabled (manual only)*. A toggle for **PII redaction before external calls**, with a **redaction preview** showing a message before and after masking (phones, UPI IDs, names replaced by tokens).
- **Data retention** settings and encryption-at-rest indicator (informational in POC).
- **Access log** for who viewed which case.

### S22 Test Lab & Guided Demo *(REQ-E demos, D3)*
Because real suspects must not be contacted, the POC includes a **scammer simulator** panel.
- **Scenario picker:** Investment scam on Telegram, Task scam on WhatsApp, Fake shop (two sites), Customer-care impersonation.
- **Simulator controls:** inject suspect message, inject surprise (new wallet, new website, contradiction, suspicion of bot, OTP request), speed.
- **Guided demo script** (stepper) that walks through E1 to E6, auto-navigating screens and highlighting the relevant UI:
  1. Show simulated connector status for two messaging platforms and two e-commerce sites, plus the outstanding access requirements for other connectors.
  2. Autonomous conversation reacting to an unexpected disclosure.
  3. Extraction with source links.
  4. Cross-platform exact match.
  5. Pause, review, approve or reject a suggested association.
  6. Export conversation record, indicators and evidence-linked report with hashes.
- **Metrics dashboard** (from simulator runs): identifiers extracted per conversation, turns to first identifier, repeated-question rate, guardrail blocks, human takeover rate.

---

## 7. Data model for mock data (TypeScript sketch)

```ts
type Platform = 'messenger'|'instagram'|'whatsapp'|'telegram'|'x'|'ecommerce';
type IntegrationStatus = 'connected'|'restricted'|'pending_approval'|'error';
type ConversationStatus = 'active'|'paused'|'completed'|'failed';
type DataClass = 'observed'|'claim'|'ai_inference';
type Verification = 'pending'|'accepted'|'rejected';
type MatchTier = 'exact'|'probable'|'weak';
type Author = 'suspect'|'ai'|'investigator'|'system';
type Autonomy = 'suggest'|'supervised'|'autonomous';

interface Case { id; ref; category; status; leadInvestigator; priority; leads: Lead[];
  background; priorRefs: string[]; objectives: Objective[]; scope: Scope; createdAt; }
interface Lead { id; platform; identifier; phone?; handle?; url?; notes?; }
interface Scope { allowedDomains: string[]; forbiddenTopics: string[]; maxMessages; maxHours;
  escalationTriggers: string[]; contactMode: 'initiate'|'inbound_only'; }
interface Connector { id; platform; status: IntegrationStatus; simulated: boolean;
  functions: Record<string,'supported'|'limited'|'unsupported'>; accounts: ConnectedAccount[];
  limits: string[]; outstandingRequirement?: string; errorLog: ErrorEntry[]; }
interface Conversation { id; caseId; platform; accountId; counterpart; status: ConversationStatus;
  autonomy: Autonomy; approvalId; budgetUsed; messages: Message[]; flags: string[]; }
interface Message { id; platformMessageId?; direction:'in'|'out'; author: Author; agent?;
  text; ts; delivery:'queued'|'sent'|'delivered'|'read'|'failed'; error?;
  attachments: Attachment[]; hash; prevHash; entities: EntityRef[]; }
interface Indicator { id; type; value; raw; dataClass: DataClass; confidence; sourceMessageIds: string[];
  firstSeen; lastSeen; verification: Verification; enrichment?: Record<string,string>; }
interface Match { id; a: string; b: string; tier: MatchTier; sharedIndicators: string[];
  explanation; sourceMessageIds: string[]; decision?: 'approved'|'rejected'|'needs_evidence'; }
interface Classification { id; accountId; category; confidence; stage; supportingMessageIds: string[];
  verification: Verification|'reclassified'; comment?; }
interface Profile { accountId; identifiers; aliases; associations; claimedLocations;
  fraudType; findings; contradictions; openQuestions; evidenceRefs; fieldVerification: Record<string,Verification>; }
interface AuditEvent { id; ts; actor; actorType:'ai'|'human'|'system'; action; target; before?; after?; reason?; hash; }
interface Approval { id; kind; caseId; requestedBy; status; risk: RiskItem[]; decidedBy?; decidedAt?; }
interface WebSession { id; conversationId; url; steps: WebStep[]; state; snapshots: Snapshot[]; stopReason?; }
interface EvidenceExport { id; caseRef; platform; exportedAt; files: {name:string; sha256:string}[]; }
```

---

## 8. Mock behaviour rules (so the POC feels real)

1. **Scripted conversations** advance on a timer; suspect messages arrive with typing indicator; AI responses follow after a 1.5 to 3 second "thinking" state that shows the planner updating.
2. **Surprise injection** (Test Lab) triggers: new indicator extracted, checklist updated, the "Next best question" changes, an alert fires if relevant.
3. **Guardrail demo:** one scripted AI draft asks for an OTP and is blocked; log entry appears.
4. **Kill switch:** pauses every active conversation and shows the global banner; each conversation logs an audit event.
5. **Hash chain:** compute real SHA-256 in the browser (`crypto.subtle.digest`) over canonical JSON of each record plus the previous hash. **Verify** recomputes it. **Simulate tampering** modifies a record to show failure.
6. **Exports are real files:** CSV and XLSX (SheetJS) and a PDF (print-CSS or jsPDF) generated from mock data, with real SHA-256 shown after generation.
7. **Correlation:** pre-seeded matches; approving or rejecting updates the graph and the audit log.
8. **Connector states** are fixed per Section S04, and the "Connect account" button runs a mock OAuth flow that ends with a clear **SIMULATED** result, never a fake "live" claim.
9. **Persistence:** keep state in memory (or localStorage in your own deployment) so refreshes during a demo don't lose the scenario, plus a **Reset demo** button.

---

## 9. Seed scenario (fictional data only)

All identifiers below are fake and use reserved or invalid patterns.

**Case:** `NCRP-DEMO-0001`, Investment / trading fraud, lead: Insp. Demo.

**Accounts and conversations**

| # | Platform | Counterpart | Notable content |
|---|----------|-------------|-----------------|
| C1 | Telegram | `@profit_guru_official` | Promises 3x returns in 7 days. Shares phone **+91 90000 11111** and UPI **tradepro88@ybl**. Claims to be in **Mumbai**. |
| C2 | WhatsApp | `+91 90000 11111` | Same phone as C1 (**exact match**). Shares link to `primeoffers-store.shop`. Claims to be in **Dubai** (**contradiction** with C1). |
| C3 | Instagram | `@quick_earn_tasks` | Task-scam narrative. Gives **UPI tradepro88@ybl** (**exact match** with C1). Status: Restricted window. |
| C4 | E-commerce | `shopnest-demo.test` (React SPA with chat widget) | Seller contact page found in footer, widget in iframe. |
| C5 | E-commerce | `megadeal-bazaar.test` (classic layout, enquiry form only) | Form found; CAPTCHA appears after 3 submissions, so the agent **stops and reports**. |
| C6 | Messenger | (Pending approval) | Not engaged: shows connector pending state. |
| C7 | X | (Error) | Shows connector error state. |

**Surprise event (E2):** mid-way in C1 the suspect says *"Send it to my cousin's account instead"* and shares a new TRC20 wallet `T-DEMO-WALLET-000000000000000001`. The AI notes the new identifier, does not repeat the UPI question, and asks about the wallet's network and purpose without implying it will send money.

**Correlation seeds (E4, E5)**
- M-001: C1 ↔ C2, **exact** (phone). Suggested; waiting for approval.
- M-002: C1 ↔ C3, **exact** (UPI). Suggested.
- M-003: C2 ↔ C4, **probable** (domain `primeoffers-store.shop` referenced).
- M-004: C3 ↔ C5, **weak** (similar narrative only). Demonstrates "weak" being hidden by default and the reject flow.
- Cross-case hit: wallet appears in `NCRP-DEMO-0000` (older case).

**Contradiction seed:** location Mumbai (C1) vs Dubai (C2).

**Playbook seed:** C1 stage "Payment pressure", category Investment/trading fraud, confidence 0.86.

**Report seed:** pre-built report for the case with all nine sections.

---

## 10. Non-functional UI requirements

- **Accessibility:** keyboard navigable, colour is never the only status signal (icons + text), WCAG AA contrast.
- **Responsiveness:** desktop first, approvals usable on tablet/phone.
- **Internationalisation-ready:** UI strings externalised; show a language chip per message (English, Hindi, Tamil, Hinglish examples) in mocks.
- **Performance:** thread virtualisation for long chats; graph handles at least 200 nodes smoothly.
- **Theming:** light and dark, consistent design tokens for the badge system in Section 3.2.
- **Safety UX:** destructive or risky actions always require confirmation; the kill switch never needs more than one click.
- **Suggested stack (UI only):** React + TypeScript + Vite, Tailwind with a component library (e.g. shadcn/ui), TanStack Table, Cytoscape.js or React Flow for the graph, Recharts for metrics, Zustand for state, MSW plus JSON fixtures for the mock API, SheetJS for XLSX, `crypto.subtle` for hashing, a PDF library or print stylesheet for PDF. Keep an `api/` interface layer so the mocks can later be swapped for the real backend without changing screens (this also mirrors the connector-independence principle, REQ-n).

---

## 11. Enhancement backlog: features that make the investigator's life easier

Priority: **P0** = include in the POC UI (high impact, low effort); **P1** = include if time permits; **P2** = mention in the abstract as roadmap.
Several of these come from the other AI's suggestions; notes show where I've adjusted them.

| ID | Feature | Why it helps the investigator | Priority | UI where |
|----|---------|-------------------------------|----------|----------|
| E-01 | **Policy-as-code guardrail layer with a visible blocked-action log** | Safety is a judging focus, and investigators see exactly what the AI was prevented from doing | P0 | S15, S08 |
| E-02 | **Hash-chained evidence with "Verify integrity"** and court-style certificate draft | Defensible evidence without manual hashing. (A certificate template needs legal review before real use.) | P0 | S18 |
| E-03 | **Three-tier correlation with "Why linked" and the standing warning** | Prevents false same-person conclusions | P0 | S11 |
| E-04 | **Active-intelligence planner** (known vs missing checklist, next-best-question with rationale, repeat guard) | Shows the AI is reasoning toward the objective, not following a script | P0 | S08 |
| E-05 | **Autonomy dial** (Suggest / Supervised / Autonomous) with 10-second cancel window | Lets investigators trust the AI gradually | P0 | S06, S08 |
| E-06 | **Escalation inbox** with reason codes | Investigator attention only when needed | P0 | S13 |
| E-07 | **Scam playbook knowledge base with stage detection** | Instantly says where in the scam the conversation is, supports MO analysis | P0 | S12 |
| E-08 | **Read-only enrichment** of indicators: domain age/registrar, UPI VPA format and bank handle check, IFSC validation, public wallet history summary, disposable-email flag | Turns raw clues into actionable leads without leaving the tool (no payments, no contacting) | P1 | S09 |
| E-09 | **Lead-to-action drafts** (bank freeze/inquiry, platform notice, telecom inquiry, follow-up reference), draft only | Saves hours of paperwork and ties into the existing national reporting pipeline | P0 | S20 |
| E-10 | **Resilient web agent demo** (layout-change recovery, CAPTCHA stop-and-report) | Directly proves REQ-b7, b9, b10 | P0 | S10 |
| E-11 | **Privacy-first AI routing** (local model option, PII redaction preview, RBAC) | Answers Condition D9 visibly | P0 | S21 |
| E-12 | **Multilingual and code-mixed handling** (Hinglish and regional languages) with a translation side pane and per-message language chip | Most Indian scam chats are not pure English | P1 | S08 |
| E-13 | **Scammer simulator + metrics** | Lets you demo safely and show measurable performance | P0 | S22 |
| E-14 | **Watchlist alerts:** notify when a known identifier reappears in any new conversation or case | Catches repeat offenders automatically | P1 | S13 |
| E-15 | **Case timeline** (all events across platforms on one time axis) | Understand the full story quickly, also useful for reports | P1 | S03w |
| E-16 | **Urgency / "golden hour" flag:** highlight when a payment request or a victim money movement is imminent | Fast bank-freeze action is time-critical | P1 | S01, S13 |
| E-17 | **Shift handover notes** (auto-summary of what changed since the last login, in the AI layer) | Continuity across investigators and shifts | P1 | S01 |
| E-18 | **Image and QR reading:** OCR text in screenshots and decode payment QR codes into identifiers | Scammers often send payment details as images | P1 | S08 |
| E-19 | **Safe link preview:** never open suspect links directly; show domain info and a sandboxed screenshot | Protects investigators and honours "no malicious content" | P1 | S08 |
| E-20 | **Objective library and persona templates** with approval presets | Faster, consistent engagement setup | P1 | S03, S06 |
| E-21 | **Two-person approval** for high-risk steps (e.g. new platform, new account contact) | Supervisor control without slowing routine work | P1 | S06, S13 |
| E-22 | **Explainability panel** ("why did the AI ask this?") and confidence indicators | Builds trust, reviewable in court context | P1 | S08 |
| E-23 | **Duplicate / case-merge suggestions** when two cases share exact identifiers | Avoids duplicated effort across units | P1 | S11 |
| E-24 | **Side-by-side account comparison** | Quick analyst workflow | P1 | S11 |
| E-25 | **Saved views and keyboard shortcuts** (pause = `P`, take over = `T`, next alert = `N`) | Speed for daily users | P2 | global |
| E-26 | **Standard exports for external systems** (STIX-style or generic JSON for intelligence-sharing tools) | Interoperability roadmap | P2 | S20 |
| E-27 | **Mobile approvals** (approve/reject on phone) | Supervisors approve from anywhere | P2 | S13 |
| E-28 | **Stylometry-style "writing similarity"** as a *weak signal only* | Marked weak and hidden by default, because writing-style similarity is unreliable and must never drive conclusions. (The other AI listed it as fuzzy evidence; I'd keep it clearly weak or skip it.) | P2 | S11 |
| E-29 | **Quality dashboard:** hallucination/uncertainty flags, unverified-items count per report | Reduces risk of unverified items leaking into reports | P1 | S20 |
| E-30 | **What-if scope simulator:** preview what the AI could and couldn't do under a given scope | Helps set safe boundaries | P2 | S06 |

### Notes and corrections to the other AI's plan

- **Telegram "Bot/user API":** use the official **Bot API** and label it inbound-first, since bots cannot start chats with strangers. Using a personal-account (user) client to initiate contact would conflict with the "no bypass of platform restrictions" condition, so show it as *not used* in the capability matrix.
- **Meta channels (WhatsApp, Messenger, Instagram):** show the **reply-window and permission limits** as constraints in the UI rather than hiding them, because this is exactly what Condition D2 asks for.
- **X:** API access tiers may not include DMs. Show Error or Restricted with the reason, unless access is confirmed.
- **"Section 63 BSA" certificate and "Sahyog-style notice":** keep them as clearly marked *draft templates* needing legal review; don't claim legal validity.
- **Agents:** the architecture on the UI side only needs to display four agents and their hand-offs (S14); backend choice (LangGraph or other) is not visible in the POC.

---

## 12. Suggested UI build order (about 5 working days)

| Day | Build |
|-----|-------|
| 1 | Design tokens and badge components, app shell (top bar, nav, banners, role switcher), mock data layer and seed scenario, source-evidence drawer, layer toggle |
| 2 | **S08 Conversation View** (thread, entity highlighting, controls, autonomy dial, AI reasoning pane, simulated live messages), S05 Inbox |
| 3 | S04/S04b Connector Hub, S06 Approval, S03 Case Wizard, S13 Approvals and Alerts, S15 Policy, S16 Audit |
| 4 | S09 Indicators, S11 Graph and suggestion queue, S12 Fraud, S17 Profiles, S10 Web Agent viewer |
| 5 | S18 Evidence Vault (real hashing), S20 Reports (real PDF/CSV/XLSX), S19 Capability and Readiness, S21 Security, S22 Test Lab and guided demo, S01 Command Center polish, reset and rehearsal |

---

## 13. Acceptance checklist (POC is "done" when...)

- [x] Every mocked connector shows **SIMULATED**; statuses Connected, Restricted, Pending Approval, Error all appear (REQ-a8, D10).
- [x] A case can be created with all required fields, and an engagement scope approved (REQ-c, j1).
- [x] The conversation view shows incoming/outgoing messages with platform, IDs, timestamps and delivery state (REQ-a, l).
- [x] The AI reacts to an unexpected disclosure and changes its next question without repeating (E2).
- [x] Extracted identifiers of all listed types exist in the mock, each opens its original message and carries a class badge (E3, REQ-f).
- [x] An exact cross-platform match is shown with "Why linked" and the same-person warning (E4, REQ-g).
- [x] A conversation can be paused, taken over and handed back, and a suggested association can be approved or rejected (E5, REQ-j).
- [x] The kill switch pauses everything in one click.
- [x] A blocked-action example is visible (OTP request) (D6).
- [x] The web agent viewer shows adaptation to a changed layout and a CAPTCHA stop (REQ-b7, b10).
- [x] The evidence vault verifies a hash chain, and a tampering demo fails verification (REQ-l).
- [x] A PDF report plus CSV/XLSX files export with SHA-256 hashes and export times (E6, REQ-m).
- [x] All Section C record fields are visible somewhere in the UI.
- [x] Capability Matrix says "Live-demonstrated: No" for mocked connectors, and the Submission Readiness list is complete (D1, F).
- [x] Profiles include every field in REQ-k, are marked as intelligence (not identification), and show verification states.
- [x] Original records remain read-only and distinct from AI and annotation layers everywhere (R5).

The [submission materials](../README.md#submission-materials) document the simulated acceptance run. Live connector demonstrations are tracked as a later milestone.

---

## 14. Open questions to settle with the team

1. Which two platforms will be live for the real demo (this decides which connector pages should be most detailed)?
2. Will the organizers supply test accounts and API access, and for which platforms?
3. Local model or hosted model for the real build (affects the Security and Privacy screen content)?
4. Do you want the POC to include a clickable "connect account" flow, or only the status display?
5. Which languages should the mock conversations include (English, Hindi, Tamil, Hinglish)?
