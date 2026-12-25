# Run the CASE TRACE proof of concept

From the source checkout, use Node.js 22.12 or later and run:

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. To verify the production build, run `npm run build`. Use localhost or HTTPS for browser SHA-256 hashing.

For the two-browser demonstration, open **Live demo** from Command Center, set up the two demo passwords on first use, sign in as Investigator and choose **Open Test Sender**. Approve the engagement and open **Demo Desk A** in Unified Inbox. In Test Sender, select **Sample contact** and **Send message**. The investigator sees the message and the locally selected reply without refreshing. Keep the server running and use only fictional data.

For autonomous Ollama replies, the two Playwright shops and authorized messaging accounts, follow the [connector setup](connector-notes.md).

Open **Test Lab** for the simulated walkthrough or visit **Submission Readiness** in the Capability Matrix for the simulated exports and recording.
