import { isNonEmptyString } from '@sniptt/guards';

import { type RecordInput } from 'src/engine/core-modules/actor/services/actor-from-auth-context.service';

const isBlank = (value: unknown): boolean =>
  !isNonEmptyString(value) || !isNonEmptyString(value.trim());

export const fillBlankCallParticipantDisplayName = (
  records: RecordInput[],
): RecordInput[] =>
  records.map((record) =>
    isBlank(record.displayName) && !isBlank(record.handle)
      ? { ...record, displayName: record.handle }
      : record,
  );
