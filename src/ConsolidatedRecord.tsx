import type { CaseFile, Thread } from './model'
import { consolidate, reportData } from './evidence'
import { Badge, ButtonLink, SourceButton, useWorkspace } from './ui'

export default function ConsolidatedRecord({ caseFile, thread }: { caseFile: CaseFile; thread: Thread }) {
  const { state, setCase, go } = useWorkspace()
  const data = reportData(state, caseFile, true, thread.id)
  const sections = consolidate(state, caseFile, true, thread.id)
  const messageIds = new Set([...data.messages, ...data.linkedRecords].map(item => item.id))
  return <div className="report-preview">
    <div className="action-group">
      <Badge>SIMULATED</Badge>
      <Badge>{thread.status}</Badge>
      <ButtonLink onClick={() => { setCase(caseFile.id); go(`reports?thread=${thread.id}`) }}>Export consolidated record</ButtonLink>
    </div>
    {sections.map(section => <section key={section.title}>
      <h3>{section.title}</h3>
      {section.lines.length ? <ul>{section.lines.map((line, index) => {
        const sourceIds = [...new Set([...line.matchAll(/\[([^\]]+)\]/g)].flatMap(([, reference]) => reference.split(', ')))].filter(id => messageIds.has(id))
        return <li key={index}>{line}{!!sourceIds.length && <span className="line"><SourceButton ids={sourceIds} /></span>}</li>
      })}</ul> : <p className="dim">No records in scope.</p>}
    </section>)}
  </div>
}
