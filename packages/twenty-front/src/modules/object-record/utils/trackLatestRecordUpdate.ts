type RecordUpdates = {
  pendingUpdateCount: number;
  latestUpdateSequenceByFieldName: Map<string, number>;
};

let lastUpdateSequence = 0;
const recordUpdatesByRecordId = new Map<string, RecordUpdates>();

export const trackLatestRecordUpdate = ({
  recordId,
  fieldNames,
}: {
  recordId: string;
  fieldNames: string[];
}) => {
  const updateSequence = ++lastUpdateSequence;

  const recordUpdates = recordUpdatesByRecordId.get(recordId) ?? {
    pendingUpdateCount: 0,
    latestUpdateSequenceByFieldName: new Map<string, number>(),
  };

  recordUpdates.pendingUpdateCount += 1;
  fieldNames.forEach((fieldName) =>
    recordUpdates.latestUpdateSequenceByFieldName.set(
      fieldName,
      updateSequence,
    ),
  );
  recordUpdatesByRecordId.set(recordId, recordUpdates);

  const computeFieldNamesUpdatedLater = () =>
    [...recordUpdates.latestUpdateSequenceByFieldName.entries()]
      .filter(
        ([, latestUpdateSequence]) => latestUpdateSequence > updateSequence,
      )
      .map(([fieldName]) => fieldName);

  let settledFieldNamesUpdatedLater: string[] | undefined;

  return {
    getFieldNamesUpdatedLater: () =>
      settledFieldNamesUpdatedLater ?? computeFieldNamesUpdatedLater(),
    settle: () => {
      settledFieldNamesUpdatedLater = computeFieldNamesUpdatedLater();
      recordUpdates.pendingUpdateCount -= 1;

      // With nothing in flight, no reply can be outdated by a newer update
      if (recordUpdates.pendingUpdateCount === 0) {
        recordUpdatesByRecordId.delete(recordId);
      }
    },
  };
};
