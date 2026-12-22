# Simulated connectors and test accounts

| Connector | Test identity shown in CASE TRACE | Simulated availability | API/service or authorization needed for live testing |
| --- | --- | --- | --- |
| Telegram | TN Cyber Demo Bot | Connected, inbound-first | Telegram Bot API, an authorized test bot and a test chat initiated within provider rules |
| WhatsApp | TN WhatsApp Test | Connected, reply window shown | WhatsApp Business Platform, an authorized test number and messaging permissions |
| Instagram | TN Instagram Test | Restricted | Authorized professional test account, permitted messaging access and the relevant reply window |
| Messenger | Demo connector, account pending | Pending approval | Authorized test page and the relevant app review and messaging permissions |
| X | Demo connector, direct messages unavailable | Error | An authorized test account and an API tier with appropriate DM permissions |
| E-commerce | TN Storefront Test | Connected for fictional snapshots | Permission to use the chosen test storefronts and their enquiry or chat facilities |

**Test scenarios:** `NCRP-DEMO-0001` contains the main investigation. `NCRP-DEMO-0002` starts in the approvals queue. `NCRP-DEMO-0000` supplies the archived wallet reference for the cross-case match. Use **Test Lab** to restore the seed.

The requirements above are planning notes for a later milestone. The current capability matrix records simulation status for all six connectors. [Known limitations](known-limitations.md)
