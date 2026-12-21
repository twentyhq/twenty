import {
  MAX_INDEXED_HANDLE_BYTES,
  PARTICIPANT_HANDLE_INDEX_WHERE_CLAUSE,
} from 'src/engine/metadata-modules/index-metadata/constants/participant-handle-index.constant';

export const getParticipantEmailCondition = (emails: string[]): string => {
  const condition = 'LOWER("participant"."handle") = ANY(:emails)';

  // Only use the partial index when every possible match fits in it.
  return emails.every(
    (email) => Buffer.byteLength(email) <= MAX_INDEXED_HANDLE_BYTES,
  )
    ? `(${condition} AND ${PARTICIPANT_HANDLE_INDEX_WHERE_CLAUSE})`
    : condition;
};
