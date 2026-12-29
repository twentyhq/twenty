// A record can be in a batch more than once, so each of its events of a workflow takes the next index
export const buildWorkflowRecordEventJobIds = ({
  dispatchId,
  runs,
}: {
  dispatchId: string;
  runs: { workflowId: string; recordId: string }[];
}): string[] => {
  const runCountByWorkflowAndRecord = new Map<string, number>();

  return runs.map(({ workflowId, recordId }) => {
    const workflowAndRecord = `${workflowId}.${recordId}`;
    const runIndex = runCountByWorkflowAndRecord.get(workflowAndRecord) ?? 0;

    runCountByWorkflowAndRecord.set(workflowAndRecord, runIndex + 1);

    return `${dispatchId}.${workflowAndRecord}.${runIndex}`;
  });
};
