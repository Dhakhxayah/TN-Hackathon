# CASE TRACE

Online fraud investigations often span messaging channels and web storefronts. Investigators need a way to review leads, preserve original records, and document how they reached a decision. CASE TRACE demonstrates an investigator-supervised workflow for online fraud cases.

The local real-time demo connects a Test Sender to the investigator workspace. A Node.js server saves fictional messages, extracts identifiers, selects follow-up questions using a local classifier and sends updates to both browsers. The investigator can pause a conversation, take over, inspect the original text and review a match across two test conversations.

In authorized Telegram and Messenger chats, a tester reported a new return fee and a change in delivery policy. Ollama generated a follow-up question for each message. CASE TRACE recorded the provider IDs, timestamps and tester confirmations. Both messages contained the same fictional email address. The investigator can compare the original messages before deciding whether to record an association.

Playwright also opened two local test shops. Harbour Books used a seller enquiry form and Field Supply used a chat dialog. Both shops changed their layouts during the test. The browser located the revised contact button, submitted the question and recorded the scripted seller response. Instagram, WhatsApp and X have implemented adapters awaiting live verification. [Connector setup and status](connector-notes.md)

The simulated platform workspace demonstrates case creation, approval, scripted conversations, account profiles and review of cross-platform leads.

[Internal test channel recording](live-demo.webm) · [PDF report](live-demo.pdf) · [CSV records](live-demo.csv)

The Evidence Vault presents a record hash chain and a tamper check. Reports and structured records export as PDF, CSV, or XLSX. A JSON evidence package includes a separate SHA-256 manifest. The workflow runs in a browser with fictional records and clearly labelled simulated connectors.

## Screenshots from the running app

![CASE TRACE command center](command-center.png)

![Simulated conversation and source evidence](conversation-evidence.png)

![Cross-platform association and review decision](association-review.png)

![Evidence vault integrity verification](evidence-integrity.png)

[Example report](sample-report.pdf) · [Sample evidence manifest](sample-evidence.manifest.json) · [Backup demo recording](demo-backup.webm) · [Known limitations](known-limitations.md)
