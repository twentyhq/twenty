// A record can be in a batch more than once, so each of its events of a trigger takes the next index
export const buildWorkflowRecordEventJobIds = ({
  dispatchId,
  runs,
}: {
  dispatchId: string;
  runs: { triggerUniversalIdentifier: string; recordId: string }[];
}): string[] => {
  const runCountByTriggerAndRecord = new Map<string, number>();

  return runs.map(({ triggerUniversalIdentifier, recordId }) => {
    const triggerAndRecord = `${triggerUniversalIdentifier}.${recordId}`;
    const runIndex = runCountByTriggerAndRecord.get(triggerAndRecord) ?? 0;

    runCountByTriggerAndRecord.set(triggerAndRecord, runIndex + 1);

    return `${dispatchId}.${triggerAndRecord}.${runIndex}`;
  });
};
