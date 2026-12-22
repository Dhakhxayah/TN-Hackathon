import type { consolidate } from './evidence'
import { SourceButton } from './ui'

export default function ReportPreview({ sections }: { sections: ReturnType<typeof consolidate> }) {
  return <div className="report-preview">
    {sections.map(section => <section key={section.title}>
      <h3>{section.title}</h3>
      {section.lines.length ? <ul>{section.lines.map(({ text, sources }, index) => <li key={index}>
        {text}
        {!!sources.length && <span className="action-group report-citations">{[...new Set(sources)].map(id => <SourceButton key={id} ids={[id]}>{id}</SourceButton>)}</span>}
      </li>)}</ul> : <p className="dim">No records in scope.</p>}
    </section>)}
  </div>
}
