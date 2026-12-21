import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';

import { chunkParticipantsById } from 'src/modules/match-participant/utils/chunk-participants-by-id.util';

describe('chunkParticipantsById', () => {
  it('orders participants across batches without reordering the input', () => {
    const participants = Array.from(
      { length: QUERY_MAX_RECORDS + 1 },
      (_, index) => ({
        id: `00000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`,
      }),
    );
    const reversed = [...participants].reverse();

    const batches = chunkParticipantsById(reversed);

    expect(batches.map((batch) => batch.length)).toEqual([
      QUERY_MAX_RECORDS,
      1,
    ]);
    expect(batches.flat()).toEqual(participants);
    expect(reversed[0]).toBe(participants[QUERY_MAX_RECORDS]);
  });
});
