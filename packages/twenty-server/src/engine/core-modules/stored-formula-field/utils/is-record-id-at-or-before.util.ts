// Record ids come from Postgres in lowercase, so their string order is their uuid order
export const isRecordIdAtOrBefore = ({
  recordId,
  boundRecordId,
}: {
  recordId: string;
  boundRecordId: string;
}): boolean => recordId <= boundRecordId;
