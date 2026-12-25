import type { CaseFile, Thread } from './model'
import { consolidate } from './evidence'
import ReportPreview from './ReportPreview'
import { Badge, ButtonLink, useWorkspace } from './ui'

export default function ConsolidatedRecord({ caseFile, thread }: { caseFile: CaseFile; thread: Thread }) {
  const { state, go } = useWorkspace()
  const sections = consolidate(state, caseFile, true, thread.id, { showCaseReference: false })
  return <>
    <div className="panel-body action-group">
      <Badge>{caseFile.liveDemo ? 'TEST ENVIRONMENT' : 'SIMULATED'}</Badge>
      <Badge>{thread.status}</Badge>
      <ButtonLink onClick={() => go(`reports?thread=${thread.id}`)}>Export consolidated record</ButtonLink>
    </div>
    <ReportPreview sections={sections} />
  </>
}
