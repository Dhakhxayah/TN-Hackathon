# CASE TRACE demo scope and limitations

CASE TRACE has a local real-time demo and a simulated platform workspace. **Live demo** uses a local Node.js server with two browser windows, synthetic messages, a local classifier and a shared JSON case file. It uses local Investigator and Administrator accounts. The internal channel runs locally. The same server supports optional messaging connectors, two Playwright test shops and Ollama. [Configuration and status](connector-notes.md)

| Area | Demo behavior | Live milestone dependency |
| --- | --- | --- |
| Messaging | The five messaging adapters passed mock transport checks. The simulated workspace shows fictional account statuses. | Organizer-approved test accounts, authorized API access, provider permissions and connector tests. |
| E-commerce | The live workspace operates Harbour Books and Field Supply in Chrome. The simulated workspace uses scripted snapshots. | Additional approved HTTPS sites require endpoint configuration and separate testing. |
| AI | Ollama can generate questions in Autonomous mode. Sensitive input pauses the thread. The internal channel defaults to a local classifier. | English question validation and pattern-based extraction can miss context or reject safe messages. |
| Evidence | SHA-256 is calculated for the local record chain and export bytes. The tamper demonstration modifies a test copy in memory. | Local custody only. Sensitive originals use encrypted storage and audited review with a 30-day retention period. |
| Data and access | The live demo stores one shared case on the server and checks permissions on requests and live updates. The simulated workspace uses browser storage and a role selector. Demo content is in English. | Production identity management, independent custody, and language testing. |
| Review | Shared identifiers and similarities are leads. Profiles include claimed facts, assessments, and review decisions. | Investigator verification against authorized source records. |

The Capability Matrix covers the simulated workspace. The live inbox reports the current test configuration and recorded exchanges. The five adapters were tested with mock transports. Both local shops recovered after a layout change. The live messaging exchanges and authorized demonstration accounts remain outstanding for E1 and F5–F6. The evidence package, example report, screenshots and recording use the fictional demo data.
