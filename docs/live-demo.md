# CASE TRACE · 27 December demonstration

The live demo runs on one computer with two browser windows. The investigator works in CASE TRACE. A teammate uses Test Sender to submit fictional messages. The server saves the case, verifies its evidence and delivers updates to both windows automatically.

[Earlier 42-second recording of the rule-based demo](../public/submission/live-demo.webm) · [PDF report](../public/submission/live-demo.pdf) · [CSV records](../public/submission/live-demo.csv)

## Start the demo

Use Node.js 22.12 or later and run these commands from the project root. Run the first two before the presentation. Keep the preview terminal open during the demo.

```sh
npm ci
npm run build
npm run preview
```

Open the local address printed by Vite. Choose **Live demo** in Command Center. On first use, set different passwords of at least ten characters for Investigator and Administrator. Setup starts an Investigator session. On later visits, choose **Investigator** and sign in. Click **Open Test Sender** in the same browser profile so it shares your session. Arrange the windows side by side. Use the same hostname and port for both. The default preview addresses are [Investigator](http://127.0.0.1:4173/?live) and [Test Sender](http://127.0.0.1:4173/?sender). The development server also supports both pages.

To demonstrate permissions, open **Live demo** in a separate private window or browser profile and sign in as **Administrator**. This keeps the investigator and sender signed in. The administrator can revoke case access or disable downloads. Sign out in any investigator window to end that session in both windows.

If a previous rehearsal is open, select **New demo case → Start new case**. This archives the previous session and opens a fresh case. Both windows should show the same case reference and **Connected**. Use fictional information throughout.

## Three-minute walkthrough

| Step | What to do | What to say |
| --- | --- | --- |
| 1 | Leave Test Sender visible. In **Engagement approval**, choose **Autonomous** and click **Approve engagement**. | “The server requires investigator approval before the test conversation can begin. The sender can now submit a message.” |
| 2 | In **Unified Inbox**, open **Demo Desk A**. In Test Sender, click **Sample contact**, then **Send message**. | “The message arrived from a second browser. The server extracted a phone number and a payment ID and selected a follow-up based on those details.” |
| 3 | Click **Pause**. Show the sender status. Click **Resume**, then send **Sample wallet**. | “I can stop intake from the investigator window. When I resume and a wallet appears, the rules ask which network it uses.” |
| 4 | In Test Sender, select **Demo Desk B**. Send “The offer uses tradepro88@ybl. Contact demo@example.test.” | “This second conversation uses the same payment ID. The server links the two messages for review.” |
| 5 | Open **Indicators**. Click **View source** for the payment ID, close the source panel and click **Accept**. | “Each finding links back to the original message. I can check the text before accepting it.” |
| 6 | Open **Intelligence Graph → Compare original messages**. Close the panel, choose **Approve association**, enter “Both messages contain the same payment ID” and click **Save decision**. | “I’m recording a shared identifier. The account operators’ identities remain unverified.” |
| 7 | Reload the investigator window. Open **Reports & Exports** and download the PDF and CSV. | “The messages and review decisions survived the reload. The report contains the source references and the export history records each file’s hash.” |

For manual intervention, use **Take over** after a message arrives. Write a fictional reply and click **Send**. The sender sees the reply immediately. Use **Resume automation → Confirm approved scope** to return to rule-based responses.

## Four backend checks

1. In **Evidence Vault**, select **Verify integrity**. The server checks the saved case against the SHA-256 chain recorded at intake. Select **Simulate tampering** and verify again to see **Tamper detected**. Select **Reset tamper demo** and verify again. The test alters a copy only.
2. In **Reports & Exports**, download PDF and CSV. The server builds each file from a saved case snapshot, checks access again and records its hash. JSON evidence packages and XLSX downloads use the same server controls.
3. In the Administrator window, clear **Allow investigator downloads**. The investigator’s download buttons disable immediately and the server rejects direct export requests. Restore the permission. Clear **Allow investigator case access** to hide the case in both investigator windows, then restore it.
4. Send “They say my withdrawal is frozen” to a fresh conversation. The offline classifier selects a question about withdrawal conditions. Send “They mentioned a processing fee” to see a different question about the fee. In **Suggest** mode, review and edit the draft before sending.

The default model is a small Naive Bayes classifier trained on synthetic examples. It weighs the latest message, extracted identifiers and the previous two incoming messages. It selects from approved questions and avoids repeating earlier replies. It works offline.

For optional free-form drafts, run the server with `CASE_TRACE_OLLAMA_MODEL` set to the name of an approved, installed local Ollama model. In **Suggest** mode, select **Draft with Ollama**. The server sends recent fictional messages to the loopback Ollama service. A generated question requires investigator review. If the model is unavailable or its output fails validation, the original draft stays available.

## Architecture of the working demo

```mermaid
flowchart TB
    subgraph Browsers[Two browser windows]
        Sender[Test Sender]
        Desk[Investigator workspace]
        Admin[Administrator permissions]
    end
    subgraph Host[Local Node.js server with Vite]
        API[Session and permission checks]
        Reports[Server reports and SHA-256]
        Verify[Evidence verification]
        Rules[Approval, extraction and local classifier]
        File[(Local JSON case)]
        Updates[Server-Sent Events]
        API --> Rules
        API --> Reports
        API --> Verify
        Reports -->|Read snapshot and save metadata| File
        Verify -->|Check saved chain| File
        Rules -->|Save case| File
        File -->|Saved snapshot| Updates
    end
    Sender -->|Synthetic message| API
    Desk -->|Approval and review| API
    Updates -->|Messages and replies| Sender
    Updates -->|Case updates| Desk
    Admin -->|Access and download policy| API
    Reports -->|File download| Desk
```

The server stores the current case in `~/.case-trace/live-demo/current.json` and archives previous sessions in the same directory. The investigator and sender receive the latest snapshot when they connect or reconnect. The local server uses one shared case, two local accounts and eight-hour server sessions. Password hashes are stored in accounts.json in the same directory. Restarting the server requires signing in again. Earlier cases receive a migration baseline when first loaded. The chain is stored alongside the case and does not provide independent custody protection. Run one instance on loopback only. The existing simulated workspace uses independent browser storage.

## Submission scope

The internal test channel demonstrates real-time delivery, local model-selected replies, source-linked extraction, matching across two conversations, manual intervention and evidence exports. The original platform connectors remain simulated. Section E1 requires genuine end-to-end exchanges with AI-generated responses on two authorized messaging platforms and adaptive interaction with two authorized e-commerce sites. The internal channel covers neither of those integration requirements. [Problem statement, pages 11–12](../agentcontext/Agentic%20AI-Powered%20Interactive%20Honeypots%20for%20Cybercrime%20Suspect%20Identification%20and%20Profiling.pdf)
