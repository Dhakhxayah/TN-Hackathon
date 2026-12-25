# CASE TRACE architecture

## Self-hosted demo plan

The [two-role architecture and delivery plan](self-hosted-demo.md) maps the browser prototype to a proposed server with a live internal test channel. [Presentation image](diagrams/self-hosted-demo.png) · [PDF](self-hosted-demo.pdf)

## Hackathon overview

The [single-slide system architecture](case-trace-system-overview.md) follows one investigation from honeypot activity to an evidence-linked case file. Download the [editable PowerPoint](case-trace-system-overview.pptx), [PDF](case-trace-system-overview.pdf), or [slide image](case-trace-system-overview.png).

## Detailed reference

The [editable PowerPoint](case-trace-architecture.pptx) uses native shapes, connectors and text. The [PDF](case-trace-architecture.pdf) has the same four 16:9 diagrams. Each diagram is available as a PNG for slide insertion or an SVG for vector editing.

| Diagram | What to present | Files |
| --- | --- | --- |
| **01. High-level architecture** | Investigator roles and fictional inputs enter the browser workspace. The workspace produces reviewed intelligence, original evidence references, and exports. | [PNG](diagrams/01-high-level.png) · [SVG](diagrams/01-high-level.svg) |
| **02. Detailed browser architecture** | React views dispatch actions to a shared TypeScript reducer. The same browser state powers simulated activities, review and evidence. | [PNG](diagrams/02-browser-architecture.png) · [SVG](diagrams/02-browser-architecture.svg) |
| **03. Investigation and evidence flow** | Walk through approval, intervention, an unexpected wallet, source links, verification and reporting using the seeded case. | [PNG](diagrams/03-investigation-evidence.png) · [SVG](diagrams/03-investigation-evidence.svg) |
| **04. Target integration architecture** | Present the proposed authorized connectors, policy gateway, four agent roles and protected backend services required for a live version. | [PNG](diagrams/04-target-integrations.png) · [SVG](diagrams/04-target-integrations.svg) |

## Implementation map

| Capability | How the browser prototype works |
| --- | --- |
| Case and operational control | The Command Center, case wizard, inbox, approvals queue and conversation console share workspace state. The reducer checks approved engagement state and simulated operator roles, applies message and time limits, and supports pause, takeover, hand-back, termination and escalation. Changing the objective creates a fresh approval request. The global pause stops AI and clears queued sends for active conversations. |
| Conversation and web simulation | In Suggest mode the investigator can edit, send or discard a draft. Supervised mode provides a 10-second cancel window. Autonomous mode records a simulated reply inside the approved limits. Test Lab and the conversation screen expose scripted surprises, a blocked OTP example, adaptive-layout snapshots and a CAPTCHA stop. Connector cards and the Capability Matrix report simulated capability and availability. |
| Extraction and investigator review | Fixtures attach identifiers and source IDs to original records. Observed identifiers, unverified claims and AI inferences have distinct labels. The source drawer opens the supporting record and highlights matching text when present. Investigators can accept, reject or annotate identifiers. |
| Associations and profiling | Exact phone, payment and wallet matches can link accounts across platforms or cases. The graph also displays seeded probable and optional weak leads. Investigators decide whether to approve, reject or ask for more evidence. Profiles show field-level review, conflicting claims, comparison, supporting evidence references, investigator annotations and follow-up tasks. |
| Evidence, activity and reports | Original messages, AI views and annotations are presented as separate layers. Timestamped events feed the dashboard, agent activity and audit views. The Evidence Vault recomputes a local record chain and uses a changed copy for the tamper demonstration. The consolidated record links case information, timeline, findings and remarks. Browser-generated PDF, CSV, XLSX and JSON exports have SHA-256 hashes of their exact bytes. The JSON evidence package has a downloadable manifest. |
| Local persistence and rehearsal | React context and a single reducer hold session state. Browser storage retains local case data and review decisions. Test Lab restores the scenario and links the demo steps. Submission Readiness links the sample artifacts. |

The implemented agent labels represent scripted responsibilities inside the browser. The Security & Privacy screen previews roles and redaction. The target architecture proposes authentication, restricted credential access, protected storage, policy-controlled model processing, and durable audit and evidence services.

## Source traceability

- [Original problem statement](../../agentcontext/Agentic%20AI-Powered%20Interactive%20Honeypots%20for%20Cybercrime%20Suspect%20Identification%20and%20Profiling.pdf), sections B(a–b, n), D and E1, specifies authorized integration mechanisms, browser stop conditions and the live demo requirement of two genuine messaging integrations and two authorized e-commerce test websites. Slide 4 shows a proposed way to meet those requirements. Section F also asks for connector documentation, live evidence, deployment instructions, demo accounts, example outputs and known limitations.
- The same statement, sections B(c–e, i–j), specifies case intake, scoped authorization, conversation management, coordinated AI capabilities, investigator controls and auditing. These are reflected on slides 1–3 at the prototype’s level of implementation and on slide 4 as target services.
- Sections B(f–h, k–m), C and E2–E6 specify identifier extraction, matching, fraud analysis, account profiles, evidence preservation and report generation. Slides 2–3 show how those outputs are connected in the prototype. The example uses the [project seed scenario](../../agentcontext/Agentic_Honeypot_UI_Feature_Spec.md#9-seed-scenario-fictional-data-only).
- Implementation references include the [app shell](../../src/main.tsx), [store and fixtures](../../src/store.ts), [state model](../../src/model.ts), [profile projection](../../src/profile.ts), [consolidated record](../../src/ConsolidatedRecord.tsx), and [evidence and export functions](../../src/evidence.ts). The project’s [known limitations](../../public/submission/known-limitations.md) describe prototype behavior.
