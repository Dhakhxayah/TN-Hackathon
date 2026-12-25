# CASE TRACE self-hosted demo

**Proposed architecture and delivery plan** · [Presentation image](diagrams/self-hosted-demo.png) · [Printable PDF](self-hosted-demo.pdf)

The first milestone is a fictional message arriving in a second browser without a refresh. The investigator can open its source, accept a finding and download a report. The administrator controls which accounts can access the case and whether downloads are allowed.

## Current browser prototype

The existing React screens, case types, review controls and report layout can carry over. The browser currently owns the role selector, state and file generation. Each browser has its own copy of the case.

```mermaid
flowchart LR
    subgraph Browser[Current browser prototype]
        UI[React workspace] -->|Actions| Store[TypeScript reducer]
        Store -->|Updated case| UI
        Store <-->|Local case data| Local[(Browser storage)]
        Store -->|Scripted messages| Rules[Indicators and profiles]
        Rules -->|Source-linked findings| UI
        Store -->|Case records| Export[Browser reports and evidence]
    end
```

## Proposed single-machine deployment

Use two Investigator accounts and one Administrator account for the full rehearsal. One investigator creates the case and another assigned investigator can approve it. A single assigned investigator can do both in the minimal demo. The Test Sender is a restricted page for a signed-in investigator with permission to submit synthetic messages to a specific case.

```mermaid
flowchart TB
    subgraph Clients[Browser sessions]
        Desk[Investigator workspace]
        Admin[Administrator settings]
        Sender[Test Sender]
    end
    subgraph Host[Self-hosted server]
        API[Node.js and Express API - session and access checks]
        Cases[Case assignments, scope and review decisions]
        Intake[Message intake and local rules]
        Reports[Reports and SHA-256]
        DB[(PostgreSQL - cases, evidence, audit and events)]
        Files[(Private export folder)]
        Stream[Authorized SSE stream]
        API --> Cases
        API --> Intake
        API --> Reports
        Cases -->|Decisions and audit| DB
        Intake -->|Originals and findings| DB
        Reports <-->|Snapshot and export metadata| DB
        Reports --> Files
        DB -->|Committed events| Stream
    end
    Desk -->|Case actions and downloads| API
    Admin -->|Assignments and permissions| API
    Sender -->|Synthetic message| API
    Stream -.->|Live updates| Desk
```

The API derives identity from the server session. It checks case membership and the requested action on each request, stream and download. Permission changes must also revoke access on open streams. The administrator manages access, connector settings and download policy. The investigator approves scope, controls engagement, reviews evidence and exports authorized records.

## Delivery estimate

Assume one full-time developer familiar with React and TypeScript, one host, synthetic data and an existing frontend. These are working days for the internal demo. The estimates include testing and diagram updates as each stage lands.

| Stage | Deliverable and acceptance check | Days |
| --- | --- | --- |
| 1. Identity and database | Sign in and out with local accounts. Seed PostgreSQL, assign a case and deny access to an unassigned account. | 2–3 |
| 2. Case controls | Create and approve a case from the existing screens. Enforce pause, closure and renewed approval after a scope change. | 2–3 |
| 3. Test Sender and live updates | Submit a fictional message twice with the same source ID. Store it once and show it in the investigator inbox without refreshing. Recover missed updates after reconnecting. | 2–3 |
| 4. Findings and review | Extract sample identifiers, link each to a source message and persist review decisions. Show an exact match between two authorized test records. | 2–3 |
| 5. Evidence and reporting | Generate PDF and CSV from the same case snapshot. Record hashes and audit events. Deny downloads when the administrator disables them. | 2–3 |
| 6. Deployment and rehearsal | Document setup, backup and restore. Test two simultaneous sessions, permission revocation and recovery after a restart. | 2–3 |

**First live message in 6–9 working days. Complete internal demo in 12–18 working days.** The first milestone uses one case and one test channel. The estimate covers PDF and CSV. Moving the existing XLSX and JSON downloads to the server would take about 1–2 additional days. During migration, disable browser-generated exports for server-backed cases so the download policy applies consistently.

## Walkthrough for the team

1. The administrator assigns a fictional case to the investigators and grants one account permission to use Test Sender.
2. The investigator approves the engagement in **Approvals & Alerts**. The server records the scope, approver and time.
3. A teammate submits a synthetic message containing the sample payment ID `tradepro88@ybl`. The server checks the active scope, records the original and creates a pending indicator with its source ID.
4. After the transaction commits, the server sends a case update through Server-Sent Events. **Unified Inbox** and **Conversation** refresh the affected records.
5. The investigator selects **View source** in **Indicators**, accepts the finding and reloads the browser to verify persistence.
6. **Reports & Exports** downloads the PDF and CSV. The investigator checks the source IDs and hashes in export history.

## Hackathon scope

The internal channel demonstrates real-time delivery using synthetic messages. Section E1 separately requires two genuine messaging integrations with AI-generated replies and recorded conversations, plus adaptive interaction with two authorized e-commerce test sites. The remaining platforms require connector implementations and documented status and access requirements. Schedule that work separately once the test accounts, permissions and sites are known. [Problem statement, pages 7 and 11](../../agentcontext/Agentic%20AI-Powered%20Interactive%20Honeypots%20for%20Cybercrime%20Suspect%20Identification%20and%20Profiling.pdf)

Implementation starting points include the [React shell](../../src/main.tsx), [case and review rules](../../src/store.ts), [case types](../../src/model.ts) and [report assembly](../../src/evidence.ts).
