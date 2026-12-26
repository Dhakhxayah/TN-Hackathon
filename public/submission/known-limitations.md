# CASE TRACE demo scope and limitations

CASE TRACE has a local real-time demo and a simulated platform workspace. **Live demo** uses a local Node.js server with two browser windows, synthetic messages, a local classifier and a shared JSON case file. It uses local Investigator and Administrator accounts. The internal channel runs locally. The same server supports optional messaging connectors, two Playwright test shops and Ollama. [Configuration and status](connector-notes.md)

| Area | Demo behavior | Live milestone dependency |
| --- | --- | --- |
| Messaging | Telegram and Messenger each received a test message, sent an Ollama reply and recorded both platform message IDs and the tester’s receipt confirmation. All five adapters passed mock transport checks. | Instagram, WhatsApp and X still require authorized live testing. |
| E-commerce | The live workspace operates Harbour Books and Field Supply in Chrome. The simulated workspace uses scripted snapshots. | Additional approved HTTPS sites require endpoint configuration and separate testing. |
| AI | Ollama can generate questions in Autonomous mode. Sensitive input pauses the thread. The internal channel defaults to a local classifier. | English question validation and pattern-based extraction can miss context or reject safe messages. |
| Evidence | SHA-256 is calculated for the local record chain and export bytes. The tamper demonstration modifies a test copy in memory. | Local custody only. Sensitive originals use encrypted storage and audited review with a 30-day retention period. |
| Data and access | The live demo stores one shared case on the server and checks permissions on requests and live updates. The simulated workspace uses browser storage and a role selector. Demo content is in English. | Production identity management, independent custody, and language testing. |
| Review | Shared identifiers and similarities are leads. Profiles include claimed facts, assessments, and review decisions. | Investigator verification against authorized source records. |

The Capability Matrix covers the simulated workspace. The live inbox reports the current test configuration and recorded exchanges. Both local shops recovered after a layout change. The public samples and recording use the internal test channel. The private evidence package contains the live case exports and screenshots.

Case LIVE-1804AFE9 covers both live messaging platforms required by E1. On 25 December 2026, the tester reported a new return fee on Telegram. On 26 December, the tester reported a delivery policy change on Messenger. Ollama asked a follow-up question on each platform. The investigator linked both exchanges to provider screenshots. The private evidence package includes those screenshots, exports and the report. The operator supplies access instructions separately. Submission and organizer access arrangements remain pending. [Demonstration instructions](connector-notes.md)
