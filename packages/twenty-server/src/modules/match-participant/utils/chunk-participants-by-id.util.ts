import chunk from 'lodash.chunk';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';

// Overlapping rematches must lock rows in the same order across batch boundaries.
export const chunkParticipantsById = <TParticipant extends { id: string }>(
  participants: readonly TParticipant[],
) =>
  chunk(
    [...participants].sort((first, second) => (first.id < second.id ? -1 : 1)),
    QUERY_MAX_RECORDS,
  );
