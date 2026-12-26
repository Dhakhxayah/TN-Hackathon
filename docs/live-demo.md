# CASE TRACE · 27 December demonstration

The two-browser walkthrough runs on one computer. For Ollama, the local shops and authorized messaging accounts, see the [connector setup](../public/submission/connector-notes.md). The investigator works in CASE TRACE. A teammate uses Test Sender to submit fictional messages. The server saves the case, verifies its evidence and delivers updates to both windows automatically.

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

## Case scope and review

Use **Edit case and scope** before approval to enter the fictional complaint reference, date, suspected category, background and prior references. Select the authorized accounts, set the objective, and choose a limit of 2–100 messages per conversation and 1–24 hours from approval. Use **Request scope change** after approval. Submitting a revision stops engagement until an investigator approves the revised scope. Earlier messages remain in the record and count toward the limit.

In **Indicators**, use **Correct** to revise an extracted value. The source text stays intact, the corrected value returns to pending review and affected matches are recalculated. In **Account profiles**, compare accounts and review evidence for the proposed fraud category, repeated narratives, payment conditions and changed claims. Each finding has a source link. **Planner** and **Audit Log** show the evidence used to select an Ollama follow-up. The profile PDF uses the same download controls as other reports.

## Demonstration with Ollama

Use the [supervised evaluation command](../public/submission/run-instructions.md#supervised-evaluation) to load the private Telegram and Messenger settings. The two-hour approval on LIVE-1804AFE9 has expired. Before new messages, choose **Engagement approval → Request scope change**, review the accounts and shops, submit and approve **Autonomous**. Leave room for five records per shop. The investigator should approve shortly before the session.

Open each shop in **Unified Inbox**. Chrome reads the listing, submits an Ollama question and records the scripted seller answer. The planner selects a follow-up based on the answer. Chrome locates the changed enquiry control, submits the follow-up and records the second response. Check the two questions in **Planner** and the browser actions in **View source**. In **Suggest** mode, an investigator must send each draft.

The conversation component passes the incoming message to the extraction rules. Those rules attach source IDs to indicators. The correlation component compares normalized values across accounts and prior records. The profile and reporting components use the findings and review decisions. The planner passes a focus and recent context to Ollama. The server checks the question and approval before delivery.

In **Intelligence Graph → Import prior record**, enter one authorized prior case reference, source ID, platform and original non-sensitive message. For a fictional comparison, use TEST-001, MSG-001, Telegram and “Contact desk@example.test”. Expand **Matches in prior records** to compare the stored source with the shop messages. Imported text is separate from the current conversation and cannot initiate contact.

## Three-minute walkthrough without Ollama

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

## Messenger rehearsal alongside Telegram

New cases include **Messenger (simulated)** when no Messenger account is configured. To keep the saved Telegram exchange, open **Engagement approval → Request scope change**, select **Messenger (simulated) · Demo Seller** alongside Telegram, submit and approve **Autonomous** mode.

Open **Test Sender**, select **Messenger (simulated) · Demo Seller**, click **Sample delivery change** and send the message. In **Unified Inbox**, open **Demo Seller** to see the reply and inspect the sources. In **Intelligence Graph**, compare the two messages containing `demo@example.test`. The simulated conversation uses Ollama when configured and the local classifier otherwise. Its messages and exports carry a simulation label. Telegram supplies the live platform evidence for this rehearsal.

When the Messenger Page is ready, start preview with the [Messenger configuration](../public/submission/connector-notes.md#telegram-and-messenger) and select the real Page and tester in a fresh scope. The simulated conversation stays available separately for review.

## Four backend checks

1. In **Evidence Vault**, select **Verify integrity**. The server checks the saved case against the SHA-256 chain recorded at intake. Select **Simulate tampering** and verify again to see **Tamper detected**. Select **Reset tamper demo** and verify again. The test alters a copy only.
2. In **Reports & Exports**, download PDF and CSV. The server builds each file from a saved case snapshot, checks access again and records its hash. JSON evidence packages and XLSX downloads use the same server controls.
3. In the Administrator window, clear **Allow investigator downloads**. The investigator’s download buttons disable immediately and the server rejects direct export requests. Restore the permission. Clear **Allow investigator case access** to hide the case in both investigator windows, then restore it.
4. Send “They say my withdrawal is frozen” to a fresh conversation. The offline classifier selects a question about withdrawal conditions. Send “They mentioned a processing fee” to see a different question about the fee. In **Suggest** mode, review and edit the draft before sending.

The default model is a small Naive Bayes classifier trained on synthetic examples. It weighs the latest message, extracted identifiers and the previous two incoming messages. It selects from approved questions and avoids repeating earlier replies. It works offline.

With `CASE_TRACE_OLLAMA_MODEL` configured, Autonomous mode asks Ollama for a new question based on the conversation. It checks the output before sending and rechecks approval, case access and conversation status after inference. A timeout or invalid answer pauses automation. In Suggest mode, Test Sender offers a classifier draft and **Draft with Ollama**. Connected accounts and the shops use Ollama for AI replies and hold suggestions for review.

To check the safety gate, send “This is a fictional OTP” in a fresh test conversation. The investigator sees a pause and an alert. The server records a placeholder, encrypts the original separately and skips inference. Ordinary exports include the placeholder and the encrypted record hash. Resume only after review. To test matching across cases, archive the case, approve a new one and send the same fictional email with different capitalization. Open **Intelligence Graph** and expand **Matches in prior records**.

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

The server stores the current case in `~/.case-trace/live-demo/current.json` and archives previous sessions in the same directory. The investigator and sender receive the latest snapshot when they connect or reconnect. The local server uses one shared case, two local accounts and eight-hour server sessions. Password hashes are stored in accounts.json in the same directory. Restarting the server requires signing in again. Earlier cases receive a migration baseline when first loaded. For detected sensitive text, the server stores an AES-256-GCM encrypted original under the private `sealed` directory. The key is a local file restricted to the server's operating system user. The evidence chain covers the encrypted record's hash. The plaintext is excluded from ordinary snapshots, exports and model prompts. Only an investigator with case access can use **View source → Review sealed original**. Re-enter the investigator password and supply a review reason. Attempts are logged. The view hides the original after 30 seconds. Originals expire after 30 days and the server removes expired ciphertext on startup and hourly while running. Earlier placeholders without encrypted records cannot be recovered. Keep the case directory outside the web root.

The chain is stored alongside the case and does not provide independent custody protection. Run one instance on loopback only. The existing simulated workspace uses independent browser storage.

## Submission scope

The [connector setup](../public/submission/connector-notes.md) lists the supported functions, account requirements and test procedure. Local checks covered both Playwright shops, model-generated replies, exact and weak matches, archived case comparisons, intervention and export. The five provider adapters were exercised with mocked responses. Local checks covered 24 extracted indicator types, a changed location claim, a repeated recruitment narrative, an advance fee request and all four report formats. Telegram and Messenger completed the two live exchanges required by E1, each with a recorded Ollama reply and tester confirmation. The earlier recording and example exports use the internal channel. [Problem statement, pages 11–12](../agentcontext/Agentic%20AI-Powered%20Interactive%20Honeypots%20for%20Cybercrime%20Suspect%20Identification%20and%20Profiling.pdf)

The [Messenger screenshot](messenger-test.png) shows the delivery policy exchange at 11:16 am IST on 26 December 2026. The investigator confirmed receipt against both Messenger records in LIVE-1804AFE9. In **Intelligence Graph**, open **Shared email → Compare original messages** to review the match with Telegram.

For a Telegram-only walkthrough, start preview with the [private Telegram configuration](../public/submission/connector-notes.md#telegram-and-messenger). Open **Unified Inbox → Telegram** to review case LIVE-1804AFE9. The [Telegram screenshot](telegram-test.png) shows the question and reply at 10:16 pm IST on 25 December 2026. Provider message IDs 5 and 6 correspond to CASE TRACE sources LIVE-1804AFE9-3-MSG-1 and LIVE-1804AFE9-3-MSG-2. The investigator recorded receipt against both sources. The extracted email is pending review.

To send a new message after the approval window expires, open **Engagement approval → Request scope change**, select the authorized Telegram conversation, submit the scope and approve **Autonomous** mode. Send a fresh fictional message from the configured tester’s private bot chat after approval.
