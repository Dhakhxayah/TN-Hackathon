# CASE TRACE · TN Cyber Crime Wing

A frontend proof of concept for investigator-supervised online fraud cases. The workspace uses fictional records, scripted agent behaviour and simulated connectors. Case state and review decisions are stored in the browser. Reports and evidence files are generated locally.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Run `npm run build` to type-check and package the app. Evidence hashing uses the browser's Web Crypto API, available on localhost and HTTPS.

## Demo workflow

1. Open **Cases** and create a fictional case, or open the seeded Telegram conversation from **Unified Inbox**.
2. For a new case, submit the engagement scope and approve it in **Approvals & Alerts**.
3. Open a conversation and choose **Simulate next message** or **Inject surprise**. Try **Pause**, **Take over** and **Hand back to AI**.
4. Open **Indicators** and follow a source link. Use **Intelligence Graph** to compare the original messages behind an association and record a decision.
5. In **Evidence Vault**, verify the record chain, then simulate a modification and verify again. Download the JSON package and its manifest.
6. In **Reports & Exports**, download PDF, CSV and XLSX files. The export history shows the SHA-256 of each file.

**Test Lab** contains the guided walkthrough and the local demo reset. A reset restores the seeded cases and clears local changes.

## Submission materials

- [Abstract with screenshots](public/submission/abstract.md)
- [Sample PDF report](public/submission/sample-report.pdf)
- [Sample evidence package](public/submission/sample-evidence.json) and [SHA-256 manifest](public/submission/sample-evidence.manifest.json)
- [Backup demo recording](public/submission/demo-backup.webm)
- [Connector notes](public/submission/connector-notes.md) and [known limitations](public/submission/known-limitations.md)

[Application specification](agentcontext/Agentic_Honeypot_UI_Feature_Spec.md)
