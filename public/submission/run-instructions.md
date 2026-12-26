# Run the CASE TRACE proof of concept

From the source checkout, use Node.js 22.12 or later and run:

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. To verify the production build, run `npm run build`. Use localhost or HTTPS for browser SHA-256 hashing.

For the two-browser demonstration, open **Live demo** from Command Center, set up the two demo passwords on first use, sign in as Investigator and choose **Open Test Sender**. Approve the engagement and open **Demo Desk A** in Unified Inbox. In Test Sender, select **Sample contact** and **Send message**. The investigator sees the message and the locally selected reply without refreshing. Keep the server running and use only fictional data.

## Supervised evaluation

Install Google Chrome and Ollama. Start Ollama, run `ollama pull qwen2.5:0.5b` and build the application with `npm run build`. For the two live providers, the operator supplies the private files created by the [connector setup](connector-notes.md). Keep a single preview process running on the demonstration computer.

```sh
CASE_TRACE_OLLAMA_MODEL=qwen2.5:0.5b node --env-file="$HOME/.case-trace/telegram.env" --env-file="$HOME/.case-trace/messenger.env" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort
```

Open [Live demo](http://127.0.0.1:4173/?live) and sign in as Investigator. For Messenger, confirm that the public HTTPS callback ends in `/webhook` and reaches the dedicated listener on port 4180. If a temporary tunnel has restarted, update the URL in Meta and verify the callback again. The Page must subscribe to `messages`.

For a fresh test, use **Engagement approval → Request scope change** to select the authorized accounts and shops. Submit the scope and approve **Autonomous** mode. Have each tester send a new fictional message after approval. In **Unified Inbox**, open each shop and select **Open test shop**. Compare both sources in **Intelligence Graph** and record the investigator's decision. Check **Evidence Vault → Verify integrity** and use **Reports & Exports** to download the results.

For a local run with only the shops and Test Sender, use `CASE_TRACE_OLLAMA_MODEL=qwen2.5:0.5b npm run preview` in a shell without provider settings. The operator can use a separate case directory with `CASE_TRACE_DEMO_DIR` to keep rehearsals separate from the saved live case.

Open **Test Lab** for the simulated walkthrough or visit **Submission Readiness** in the Capability Matrix for the simulated exports and recording.
