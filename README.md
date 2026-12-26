# CASE TRACE · TN Cyber Crime Wing

A local investigation demo with a Node.js backend and a separate simulated frontend workspace. The workspace uses fictional records, scripted agent behaviour and simulated connectors. The simulated workspace saves data in the browser. The live demo saves case data and generates reports on the local server.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Run `npm run build` to type-check and package the app. Evidence hashing uses the browser's Web Crypto API, available on localhost and HTTPS.

## Live two-browser demo

Open **Live demo** from Command Center, set up the two demo passwords on first use, sign in as Investigator and choose **Open Test Sender**. The local Node.js server saves the shared case and sends updates to both windows. First use requires separate Investigator and Administrator passwords. The internal channel uses fictional messages and a local classifier by default. See the [walkthrough](docs/live-demo.md) and [connector setup](public/submission/connector-notes.md) for Ollama, Playwright and authorized test accounts.

## Simulated demo workflow

1. Open **Cases** and create a fictional case, or open the seeded Telegram conversation from **Unified Inbox**.
2. For a new case, submit the engagement scope and approve it in **Approvals & Alerts**.
3. Open a conversation and choose **Simulate next message** or **Inject surprise**. Try **Pause**, **Take over** and **Hand back to AI**.
4. Open **Indicators** and follow a source link. Use **Intelligence Graph** to compare the original messages behind an association and record a decision.
5. In **Evidence Vault**, verify the record chain, then simulate a modification and verify again. Download the JSON package and its manifest.
6. In **Reports & Exports**, download PDF, CSV and XLSX files. The export history shows the SHA-256 of each file.

**Test Lab** contains the guided walkthrough and the local demo reset. A reset restores the seeded cases and clears local changes.

## Submission materials

- [Internal Test Sender recording](public/submission/live-demo.webm) · [PDF report](public/submission/live-demo.pdf) · [CSV records](public/submission/live-demo.csv)
- [Live Telegram and Messenger walkthrough](docs/live-demo.md#submission-scope) · [Evaluation instructions](public/submission/run-instructions.md)

- [Abstract with screenshots](public/submission/abstract.md)
- [Sample PDF report](public/submission/sample-report.pdf)
- [Sample evidence package](public/submission/sample-evidence.json) and [SHA-256 manifest](public/submission/sample-evidence.manifest.json)
- [Backup demo recording](public/submission/demo-backup.webm)
- [Connector notes](public/submission/connector-notes.md) and [known limitations](public/submission/known-limitations.md)

[Application specification](agentcontext/Agentic_Honeypot_UI_Feature_Spec.md)
