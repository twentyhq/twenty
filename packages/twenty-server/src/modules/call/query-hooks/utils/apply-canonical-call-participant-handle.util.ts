import { isString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { canonicalizePersonHandle } from 'src/modules/match-participant/person-handle-field/utils/canonicalize-person-handle.util';

// stored canonical so a person change finds participants by exact handle, as message ingestion does
export const applyCanonicalCallParticipantHandle = <
  TRecord extends { handle?: unknown; [key: string]: unknown },
>(
  record: TRecord,
): TRecord => {
  const handle = canonicalizePersonHandle({
    type: FieldMetadataType.PHONES,
    value: isString(record.handle) ? record.handle : null,
  });

  return isDefined(handle) ? { ...record, handle } : record;
};
