# CASE TRACE frontend review and investigator walkthrough

[Step-by-step application flow and component map](application-flow.md) · [Matching CSV for the seeded case](NCRP-DEMO-0001.csv)

The frontend supports a fictional investigation from case creation to a downloadable, evidence-linked PDF. **The full problem statement remains partially satisfied.** The mandatory live integrations, adaptive AI and production security controls are outstanding.

The review uses the [12-page problem statement](../../agentcontext/Agentic%20AI-Powered%20Interactive%20Honeypots%20for%20Cybercrime%20Suspect%20Identification%20and%20Profiling.pdf) as the acceptance criteria. The [UI specification](../../agentcontext/Agentic_Honeypot_UI_Feature_Spec.md) defines a mock proof of concept. This distinction matters for sections A, D1 and E1.

## What the browser test established

The TypeScript and Vite production build passed. In a fresh Chrome session I created and approved a fictional Telegram case, simulated two incoming messages, paused automation, took over, sent a manual reply, inspected evidence, accepted an indicator and created a follow-up. In the seeded case I compared two platform records, approved a shared identifier, created a follow-up, verified the evidence chain and detected a simulated alteration. The downloaded JSON matched its manifest. I independently calculated SHA-256 for the JSON, PDF, CSV and XLSX downloads and matched the values in export history.

- [New case PDF](NCRP-DEMO-9999.pdf) contains five messages, eight extracted indicators and a wallet follow-up. The case has one conversation, so its correlation section is empty.
- [Seeded case PDF](NCRP-DEMO-0001.pdf) contains the reviewed Telegram–WhatsApp phone association, supporting messages and a wallet follow-up. This is the better example for demonstrating correlation.

Both reports came from the current build with **Include unverified findings** selected. The two investigations used separate active cases. The checks cover the listed interactions and source inspection. They do not establish live connectivity or production security.

## Investigator workflow

1. **Start the interface.** From the repository root, use Node.js 20.19+ or 22.12+ and run the commands below. Open the localhost URL Vite prints. Browser hashing requires localhost or HTTPS.

   ```sh
   npm ci
   npm run dev
   ```

2. **Choose the investigation.** Command Center opens with the Investigator role and the approved case NCRP-DEMO-0001. The top case selector switches the working case. NCRP-DEMO-0002 is awaiting approval. For the quickest correlation demo, stay on 0001 and open Unified Inbox. To start from scratch, select **New case** on Command Center or under Cases. Use fictional data. The app saves changes in browser local storage. An administrator can reset the demo in Test Lab. This clears local case changes and preserves the download permission.

3. **Complete the six wizard screens.** Use **Continue** between screens.

   | Screen | Input |
   | --- | --- |
   | Case basics | Unique complaint reference, date, suspected fraud category, priority, investigator and unit. |
   | Counterpart leads | Platform and handle or account ID. Add phone, website and notes if available. Use **Add lead** for another account. |
   | Background | Complaint background, previous references and optional supporting filenames. Only filenames are retained. |
   | Accounts and scope | Check the assigned demo account. Messaging leads are inbound only. E-commerce also offers Initiate. |
   | Objective and limits | Define the objective, permitted and forbidden topics, message and duration limits, allowed domains, working hours and escalation triggers. |
   | Review | Check the scope and select **Submit for approval**. The app creates a pending conversation for each lead. |

4. **Authorize the engagement.** The submission opens Engagement approval. You can revisit it through Approvals & Alerts. The investigator selects **Suggest** for manual draft approval, **Supervised** for a ten-second send countdown, or **Autonomous** for an immediate simulated reply. Select **Approve engagement** and **Open conversation**. Rejection requires a reason. **Request scope change** revises the objective and returns the engagement to approval.

5. **Run a conversation.** In Unified Inbox, open the relevant account. On a fresh lead choose **Simulate next message**. The first scripted disclosure includes a name, handle, email, phone and UPI ID. In Suggest mode, review the draft and use **Send draft**, **Edit** or **Cancel draft**. Select **Inject surprise** in Planner to introduce a wallet reference. The scripted response asks which network it uses. The seeded Telegram account is @profit_guru_official. **Run blocked-action demo** illustrates an OTP restriction.

6. **Intervene and record observations.** Use **Pause** and **Resume**, or **Take over** to enter a manual simulated reply. **Hand back to AI** returns control. **Escalate** requests review. **Stop & close** ends the thread. The top-bar **Pause all AI** affects active conversations across cases. Use **Annotations** to add investigator remarks. Original, AI summary and Record show different views of the conversation. Agent Activity and Audit Log show recorded actions.

7. **Review indicators.** In **Indicators**, search for a value and select **View source**. Compare the original text, platform, timestamp and message ID. Choose **Accept**, **Reject** or **Annotate**. An annotation records a correction in a note. It leaves the extracted value intact.

8. **Review a relationship.** In **Intelligence Graph** on NCRP-DEMO-0001, select the shared phone number and **Compare original messages**. Telegram C1-MSG-3 and WhatsApp C2-MSG-1 contain the same number. Choose **Approve association**, **Reject** or **Needs more evidence**, enter a reason and save. Approval records a relationship between accounts. Identity remains unverified. A fresh case needs multiple matching conversations for this step. Two different platforms receiving the first scripted message produce matching phone and UPI values.

9. **Assess the account.** Use **Fraud Analysis** and **Account Profiles** to inspect the suggested category, payment references, claims, contradictions and unresolved questions. Review the underlying messages before accepting findings. The seeded accounts claim Mumbai and Dubai. These are claims by linked accounts. The profile also offers follow-up tasks after verification.

10. **Include investigative next steps.** In Command Center, open the Investigator clue queue. Review the source messages and choose **Create follow-up** on a wallet or location clue. Confirm **Include in report**. A graph decision of **Needs more evidence** also creates a follow-up. Without selected clues, annotations or tasks, the PDF can show “No records in scope” under follow-up.

11. **Verify and export evidence.** Open **Evidence Vault** and select **Verify integrity**. The browser compares the original-message hash chain against its current baseline. For the demo, use **Simulate tampering**, verify again, then **Reset tamper demo**. **Export evidence** downloads a JSON package and a separate manifest with filename, size, timestamp and SHA-256. This step is optional for PDF creation.

12. **Generate the PDF.** Use **Reports & Exports** in the sidebar for the active case, or **Export** inside a conversation for a single thread. The latter can include supporting records from linked threads. Check the preview and **Include unverified findings**. With the option enabled, pending and rejected items can appear with their status. Turning it off filters indicators, assessments and findings to Accepted and associations to Approved. Original messages and audit events remain in scope. The preview omits the case reference, which is printed in the PDF.

13. **Check the output.** Select **Download PDF**. The browser builds the report with jsPDF, wraps text across pages, hashes the file bytes, starts the download and records the export in history. Open the timestamped PDF and compare its SHA-256 against **Export history**. The PDF uses printed message IDs to link findings to supporting text. CSV and XLSX are separate downloads.

## Requirements assessment

### Sections A and B

| Requirement | Current coverage | Remaining gap |
| --- | --- | --- |
| A and B(a) platform engagement | Simulated accounts, independent histories, delivery labels and connector limitations. | Authorized authentication, inbound reception, permitted replies and delivery monitoring across the six requested platform types. |
| B(b) e-commerce | ShopNest demonstrates a layout change. MegaDeal demonstrates stopping at CAPTCHA. | Both are scripted snapshots. Controlled browsing, interface discovery, navigation, real exchanges and interaction capture require implementation. |
| B(c) cases and leads | Covered in the demo. The wizard records scope, multiple leads and approval. | Actual account selection and platform permission enforcement depend on connectors. |
| B(d) conversation management | Three modes, draft controls, escalation and a wallet surprise. | Four predefined messages and replies drive the flow. Context-based generation and adaptation to arbitrary replies remain outstanding. |
| B(e) coordinated agents | Activity records and shared state demonstrate conversation, extraction, correlation, profiling and reporting. | The reducer and local functions implement the workflow. Autonomous AI decision-making across these functions is missing. |
| B(f) extraction | The demo covers names, aliases, contacts, accounts, financial details, locations, websites, schemes and other identifiers with source IDs and classifications. | Incoming example messages carry predefined indicator pairs. General extraction from new text and attachments remains outstanding. |
| B(g) correlation | Exact, probable and weak examples with source comparison. New matches use exact phone, UPI or wallet values across different platforms in one case. | Cross-case matching, same-platform matching, broad identifier comparison and automatic similarity analysis. The archived wallet in 0000 is excluded by the current case filter. |
| B(h) fraud analysis | Payment and promotion rules, location contradictions, supporting records and review. | The category comes from the case. Independent classification, repeated narrative detection and broader changes in claims need implementation. |
| B(i) dashboard | Command Center, Unified Inbox, alerts, conversations, indicators and linked review screens cover the simulated workflow. | Live account and authentication states and cross-case results. |
| B(j) investigator controls | Approval, scope revision, pause, takeover, closure, review and audit. Message limits and new-case time limits are checked. | Enforce topics, domains, working hours, escalation rules and permissions at send time. Support structured indicator correction. The main demo case bypasses the duration check. |
| B(k) profiling | Account-level evidence, identifiers, claims, relationships, findings, questions and verification status. | Broader analysis of real disclosures and cross-case intelligence. |
| B(l) preservation | Original records, separate notes, timestamps, IDs, local hash chain, simulated failures, JSON and manifest. | Durable records, attachment references, actual website interactions and provider failures. The baseline is rebuilt from local records. |
| B(m) reporting | PDF, CSV and XLSX downloads verified. Nine report sections cover the requested content, including selected follow-ups. | The timeline groups messages and actions separately. Follow-up content depends on investigator selection. |
| B(n) extensibility | Shared platform metadata and a common thread model. | Standard connector operations, secure credentials, restricted account access and enforceable external transmission controls. |

### Section C and conditions D1–D10

The consolidated output covers case reference, platform, account, integration and conversation status, messages, actions, identifiers, associations, fraud assessment, behaviour, claims, evidence, review and remarks across the workspace and exports. The statuses and identities are simulated.

- **D1, D2, D3 and D10.** The Capability Matrix marks all six connectors simulated with Live-demonstrated set to No. The app displays pending, restricted and error states. Authorized test accounts, consenting participants, approved sites and actual permission checks are required for the live demonstration.
- **D4, D5 and D6.** Initial approval and selected limits work locally. CAPTCHA and OTP stops are scripted examples. Enforcement for arbitrary drafts, permissions, rate limits and prohibited operations remains outstanding.
- **D7 and D8.** The demo links findings to original messages, distinguishes claims and permits human review. Original messages and annotations have separate views. A shared identifier is a lead.
- **D9.** The role selector, redaction and routing controls are previews. Browser-local storage and user-selectable roles leave authentication, access enforcement, secure storage and third-party processing controls outstanding.

### Demonstration and submission

| Requirement | Assessment |
| --- | --- |
| E1 | Outstanding. Demonstrate end-to-end reception, AI replies and recording on at least two authorized messaging platforms, plus adaptive interaction with two differently structured authorized test sites. Provide implementations, status, functions and access requirements for the remaining platforms. |
| E2 | Partial. The wallet scenario changes the next question through a fixed fixture. |
| E3–E5 | Demonstrated with fictional data. Source-linked extraction, an exact cross-platform match, pause, takeover and association review work locally. |
| E6 | Demonstrated. Evidence package, manifest, linked PDF and structured downloads work locally. |
| F1–F2 | Frontend source, local setup and build instructions are available. Full service deployment instructions remain outstanding. |
| F3–F6 | Connector and permission planning notes exist. Implemented connectors, actual service configuration, live test evidence and authorized test environments remain outstanding. |
| F7–F9 | Sample conversations, extracted intelligence, report and limitations are available in [submission materials](../../public/submission/). |

## Implementation references

[Navigation and active case](../../src/main.tsx) · [Case and conversation controls](../../src/Operations.tsx) · [Simulation and review decisions](../../src/store.ts) · [Seed data and case filtering](../../src/model.ts) · [Profiles](../../src/profile.ts) · [Clues](../../src/clues.ts) · [Review and export screens](../../src/Intelligence.tsx) · [Report and hash generation](../../src/evidence.ts) · [Integration and security previews](../../src/Support.tsx)
