import { type ObjectRecord } from 'twenty-shared/types';

type JunctionRecord = Record<string, unknown>;

export const computeJunctionRecordChanges = ({
  existingJunctionRecords,
  desiredJunctionRecords,
}: {
  existingJunctionRecords: ObjectRecord[];
  desiredJunctionRecords: JunctionRecord[];
}): {
  junctionRecordIdsToDelete: string[];
  junctionRecordsToCreate: JunctionRecord[];
} => {
  const comparedColumnNames = [
    ...new Set(desiredJunctionRecords.flatMap(Object.keys)),
  ];

  const toComparisonKey = (junctionRecord: JunctionRecord) =>
    JSON.stringify(
      comparedColumnNames.map(
        (columnName) => junctionRecord[columnName] ?? null,
      ),
    );

  const existingComparisonKeys = new Set(
    existingJunctionRecords.map(toComparisonKey),
  );

  const desiredJunctionRecordByComparisonKey = new Map(
    desiredJunctionRecords.map((junctionRecord) => [
      toComparisonKey(junctionRecord),
      junctionRecord,
    ]),
  );

  return {
    junctionRecordIdsToDelete: existingJunctionRecords
      .filter(
        (junctionRecord) =>
          !desiredJunctionRecordByComparisonKey.has(
            toComparisonKey(junctionRecord),
          ),
      )
      .map((junctionRecord) => junctionRecord.id),
    junctionRecordsToCreate: [...desiredJunctionRecordByComparisonKey.entries()]
      .filter(([comparisonKey]) => !existingComparisonKeys.has(comparisonKey))
      .map(([, junctionRecord]) => junctionRecord),
  };
};
