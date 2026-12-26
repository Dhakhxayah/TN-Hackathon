# CASE TRACE demo scope and limitations

CASE TRACE has a local real-time demo and a simulated platform workspace. **Live demo** uses a local Node.js server with two browser windows, synthetic messages, a local classifier and a shared JSON case file. It uses local Investigator and Administrator accounts. The internal channel runs locally. The same server supports optional messaging connectors, two Playwright test shops and Ollama. [Configuration and status](connector-notes.md)

| Area | Demo behavior | Live milestone dependency |
| --- | --- | --- |
| Messaging | Telegram received a test message, sent an Ollama reply and recorded both platform message IDs and the tester’s receipt confirmation. Messenger rehearsal uses a labeled local Test Sender conversation. All five adapters passed mock transport checks. | A second live platform requires an authorized account, provider permissions and a recorded exchange. |
| E-commerce | The live workspace operates Harbour Books and Field Supply in Chrome. The simulated workspace uses scripted snapshots. | Additional approved HTTPS sites require endpoint configuration and separate testing. |
| AI | Ollama can generate questions in Autonomous mode. Sensitive input pauses the thread. The internal channel defaults to a local classifier. | English question validation and pattern-based extraction can miss context or reject safe messages. |
| Evidence | SHA-256 is calculated for the local record chain and export bytes. The tamper demonstration modifies a test copy in memory. | Local custody only. Sensitive originals use encrypted storage and audited review with a 30-day retention period. |
| Data and access | The live demo stores one shared case on the server and checks permissions on requests and live updates. The simulated workspace uses browser storage and a role selector. Demo content is in English. | Production identity management, independent custody, and language testing. |
| Review | Shared identifiers and similarities are leads. Profiles include claimed facts, assessments, and review decisions. | Investigator verification against authorized source records. |

The Capability Matrix covers the simulated workspace. The live inbox reports the current test configuration and recorded exchanges. Both local shops recovered after a layout change. The bundled samples and recording use the internal test channel.

Telegram covers one of the two platforms required by E1. On 25 December 2026, the tester reported a new return fee and Ollama asked how much the fee was. The investigator linked both messages to the Telegram screenshot in case LIVE-1804AFE9. The private evaluator package contains the screenshot, conversation export, report and local access instructions. The second authorized exchange and organizer access arrangements remain pending for F5–F6. [Demonstration instructions](connector-notes.md)
