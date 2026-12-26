# Authorized test integrations

Use consenting testers, fictional content and approved accounts only. The **Live demo** server supports five messaging APIs and two local browser shops. The separate simulation workspace uses seeded cases. All five messaging adapters passed mock checks. Telegram and Messenger completed live exchanges with tester confirmation. Instagram, WhatsApp and X still require live verification.

## Local setup

Install Node.js 22.12 or later, Google Chrome and Ollama. Start Ollama locally. From the project root run:

```sh
npm ci
npm run build
ollama pull qwen2.5:0.5b
CASE_TRACE_OLLAMA_MODEL=qwen2.5:0.5b npm run preview
```

Open `http://127.0.0.1:4173/?live` and sign in as Investigator. Set up the two passwords on first use. Create a **New demo case** after changing connector settings. In **Engagement approval → Edit case and scope**, enter the complaint details, choose authorized accounts, set the objective and limits, and submit for approval. Review the saved scope, choose **Autonomous** and approve. Submitting a change pauses engagement and invalidates earlier approvals. A conversation excluded from the scope keeps its evidence and cannot receive or send messages. The **Unified Inbox** shows the test integrations and available conversations. Keep the app on loopback.

The model receives up to eight recent messages on the local Ollama endpoint. The server removes recognized contact identifiers from the prompt and withholds detected OTP and password messages. It validates English questions, checks for repeats and rechecks authorization before delivery. If the model is unavailable or both attempts fail, automation pauses. Test Sender can use the offline classifier when the model setting is absent. Connected conversations require Ollama for automatic questions.

Each tester variable accepts comma-separated numeric IDs. A Telegram bot uses a single poller for its configured testers. To add another Telegram bot or Messenger Page, set `CASE_TRACE_ACCOUNTS` to a JSON array. The following example uses fictional IDs and refers to a separate secret variable.

```json
[{"platform":"Telegram","account":"100","testers":"101,102","tokenEnv":"CASE_TRACE_SECOND_TOKEN"}]
```

Open a configured conversation and use **Check authentication** to verify the account ID. This checks the account endpoint. Sending and receiving still depend on the provider's messaging permissions and webhook or polling configuration. The server records sanitized error codes without provider response bodies or credentials.

## Telegram and Messenger

For the saved Telegram demonstration, start Ollama and use the private configuration created by `scripts/setup-telegram.py`. Node loads the bot and tester settings for this process.

```sh
CASE_TRACE_OLLAMA_MODEL=qwen2.5:0.5b node --env-file="$HOME/.case-trace/telegram.env" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort
```

For a second exchange on Messenger, run `node scripts/setup-messenger.mjs` in a private terminal with the authorized Page ID, Page token and app secret. Follow its prompts to verify the webhook and receive the tester's signed setup message. Stop the setup listener before starting preview. Add `--env-file="$HOME/.case-trace/messenger.env"` immediately after the Telegram environment file argument above. Create a new case for the two accounts and approve the scope before sending the demonstration messages. The setup message only establishes the tester ID.

Set the following variables in the server process environment before starting preview. Use a private shell or a secret manager. Keep tokens out of browser code, source control and screenshots.

| Platform | Environment variables | Required access and functions |
| --- | --- | --- |
| Telegram | `CASE_TRACE_TELEGRAM_TOKEN`, `CASE_TRACE_TELEGRAM_USER` | BotFather token and the numeric ID of the consenting tester. Use a dedicated bot with no competing webhook or poller. The server polls private text messages and replies through the Bot API. [Bot API](https://core.telegram.org/bots/api#getupdates) |
| Messenger | `CASE_TRACE_PAGE_ID`, `CASE_TRACE_PAGE_TOKEN`, `CASE_TRACE_MESSENGER_USER` | Meta app, Page access token, Page ID, Page-scoped tester ID, messaging permission and a Page subscription to messages. The tester must have access to the development app or the app must have the required approvals. [Messenger messaging rules](https://developers.facebook.com/docs/messenger-platform/send-messages/) |

For Messenger, also set `CASE_TRACE_META_SECRET` to the app secret and `CASE_TRACE_META_VERIFY` to a private verification token. Configure an HTTPS callback that forwards only **/webhook** to **http://127.0.0.1:4180/webhook**. The dedicated listener verifies the challenge and checks the raw POST body against the SHA-256 signature. Use `CASE_TRACE_META_PORT` to change the listener port and `CASE_TRACE_META_VERSION` to select the permitted Graph version, default `v27.0`. [Meta webhook setup](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/)

After approval, have the tester initiate a private conversation on each platform. Send a fictional message about a changed offer, such as “The listing now charges a return fee. Contact Demo@Example.test.” On the second service use “The delivery policy changed. Contact demo@example.test.” Confirm that each platform receives a new question, then check the saved inbound and outbound platform IDs in CASE TRACE. In **Intelligence Graph**, compare the original messages for **Shared email**. Record the decision and export the evidence package and report. For each AI reply, open **View source → Record tester confirmation** after the tester verifies receipt on the platform. Enter the reference to the corresponding screenshot or recording. The investigator’s confirmation links the incoming and outgoing records in the audit log and exports. Keep the provider-side recording with the authorized test account details and timestamps for E1 and F5. For F6, document the approved test environment and arrange access separately with the organizers. Keep tokens and passwords out of the evidence files.

## Other connectors

The optional adapters use the same approval, account filtering, recording and reply gates. They need separate authorization and end-to-end verification. The Meta adapters share the webhook settings above and require the corresponding object subscriptions.

| Platform | Environment variables | Required access and functions |
| --- | --- | --- |
| Instagram | `CASE_TRACE_INSTAGRAM_ID`, `CASE_TRACE_INSTAGRAM_TOKEN`, `CASE_TRACE_INSTAGRAM_USER` | Professional test account, Instagram Login access token, Instagram-scoped tester ID and messaging permissions. Receives signed message events and uses the Instagram messages API. [Instagram API](https://developers.facebook.com/docs/instagram/platform/instagram-api/changelog/) |
| WhatsApp | `CASE_TRACE_WHATSAPP_ID`, `CASE_TRACE_WHATSAPP_TOKEN`, `CASE_TRACE_WHATSAPP_USER`, `CASE_TRACE_WHATSAPP_AUTHORIZED=yes` | Cloud API phone number ID, messaging token, opted-in test number in digits, and approved use case. Check the AI restrictions before enabling this adapter. The authorization flag requires explicit confirmation of permission for this use. Receives text webhooks and sends session replies. [Cloud API](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview) · [Business Solution Terms](https://www.whatsapp.com/legal/business-solution-terms) |
| X | `CASE_TRACE_X_ID`, `CASE_TRACE_X_TOKEN`, `CASE_TRACE_X_USER`, `CASE_TRACE_X_AUTHORIZED=yes` | Authorized account ID, tester ID, user-context token with DM read and write access, appropriate API tier and permission for automated replies. Polls the configured one-to-one conversation and sends text replies. [Direct message API](https://docs.x.com/xdks/python/reference/clients/direct-messages) |

The server accepts only configured test identities and messages received after approval. It applies a 24-hour maximum reply window and the shorter case time limit. It keeps message IDs, source timestamps and supported attachment references. Attachment processing pauses for review. A **Sent** receipt records provider acceptance. The tester must confirm receipt on the platform. Messenger delivery events and WhatsApp status events update delivery separately from the original message. Subscribe to the relevant webhook events. The server preserves supported attachment references without downloading files.

For authorized history retrieval, set `CASE_TRACE_HISTORY=Messenger,X` or list only the approved service. In an approved conversation, select **Take over → Import earlier messages**. This fetches up to 20 recent provider records, checks the participant IDs and imports only earlier records within the remaining case budget. Repeated imports skip recorded platform IDs. Imported history cannot authorize a reply or trigger automatic sending. Telegram, WhatsApp and Instagram use the locally recorded conversation history.

## Playwright shops and review

In the approved **Unified Inbox**, open **Harbour Books** and click **Open test shop**. Playwright follows the product link, reads the listing, opens a seller enquiry and records the question and answer. Repeat with **Field Supply**, which uses a chat dialog. The browser uses visible controls and accessibility roles on the two local sites. It stops on unsupported authentication, CAPTCHA or missing controls. The shops return scripted fictional seller responses. After the first answer, both fixtures switch to a revised product region and contact form. Autonomous mode asks one further question based on the answer and stops after the second response. Suggest mode prepares a draft for review. A header sign-in link is allowed. A visible password field, login requirement or CAPTCHA stops the visit. The browser asks Ollama to select a contact button from bounded labels. It can recover an unambiguous control by its accessible name. Check **View source** for the visited pages, control selection, question and answer. [Playwright locators](https://playwright.dev/docs/locators)

The two shops share a fictional email with different capitalization. Review the match, pause a conversation, inspect the source, then approve or reject the suggested association. The report includes the visited pages and message records. To repeat a check with a different question, use **Suggest** to review a draft or **Take over** to enter a public listing question manually.

To add an authorized website, set `CASE_TRACE_SHOPS` to a JSON array of exact HTTPS endpoints. For example, with a fictional test host:

```json
[{"url":"https://shop.example.test/","listing":"https://shop.example.test/product","submit":"https://shop.example.test/enquiry","assets":["https://shop.example.test/chat.js","https://shop.example.test/shop.css"]}]
```

Omit `listing` for a direct product page. The optional `assets` list allows only the named same-origin JavaScript and CSS files with matching content types. Other resources, including third-party widgets, remain blocked. Use the same origin for all endpoints. Select the site in **Edit case and scope** and approve it before opening the shop. The supported test interface uses a product article or labelled region, a single message field, a send button and a live response region. External navigation is limited to the configured pages. Only the approved submission endpoint can receive a POST during delivery. Redirects, unsupported controls and authentication challenges stop the workflow. The two local fixtures were tested in Chrome. Additional sites require separate verification.

The sample recordings and files cover earlier fictional scenarios. [Known limitations](known-limitations.md)
