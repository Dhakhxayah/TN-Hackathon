# CASE TRACE system architecture

[Editable PowerPoint](case-trace-system-overview.pptx) · [Single-page PDF](case-trace-system-overview.pdf) · [Slide image](case-trace-system-overview.png)

![Six steps run left to right. Approve scope, capture activity, route events, find leads with AI, verify leads, and export the case. Investigator controls feed back into the engagement. The evidence vault preserves originals, source links and the audit trail.](case-trace-system-overview.png)

The browser demo uses fictional records, simulated connectors, scripted AI and local storage. It generates real export files and SHA-256 hashes. A live deployment would add authorized platform connectivity, controlled model access and protected backend storage. [Demo scope and limitations](../../public/submission/known-limitations.md)

## Mermaid source

```mermaid
flowchart LR
    scope["<b>01 Approve scope</b><br/>Test accounts, objectives and limits"]
    capture["<b>02 Capture activity</b><br/>Messages and web captures"]
    intake["<b>03 Route events</b><br/>Connectors sort events by case"]
    ai["<b>04 AI finds leads</b><br/>Identifiers, links, fraud patterns and profiles"]
    review["<b>05 Verify leads</b><br/>Inspect sources, then accept, correct or reject"]
    outputs["<b>06 Export case</b><br/>PDF, CSV, XLSX, JSON and file hashes"]
    evidence[("<b>Evidence vault</b><br/>Original records, source links and audit trail")]

    scope -->|Case scope| capture
    capture -->|Raw events| intake
    intake -->|Case events| ai
    ai -->|AI leads| review
    review -->|Reviewed record| outputs
    review -. Pause, take over or stop .-> capture
    capture -->|Save originals| evidence
    ai -->|Link to sources| evidence
    review <-->|Read and audit| evidence

    classDef approval fill:#e7f1ff,stroke:#abcdf4,color:#14213b
    classDef activity fill:#e3f5fc,stroke:#acd9eb,color:#14213b
    classDef routing fill:#e0f5f0,stroke:#a3ded1,color:#14213b
    classDef analysis fill:#f0e9ff,stroke:#d4c1fa,color:#14213b
    classDef verification fill:#fff0db,stroke:#edc892,color:#14213b
    classDef records fill:#eceefd,stroke:#bec6ef,color:#14213b
    class scope approval
    class capture,outputs activity
    class intake routing
    class ai analysis
    class review verification
    class evidence records
```
