import { FieldMetadataType } from 'twenty-shared/types';

import { type PersonHandleField } from 'src/modules/match-participant/person-handle-field/types/person-handle-field.type';

export const CALL_PARTICIPANT_PERSON_HANDLE_FIELD: PersonHandleField = {
  name: 'phones',
  type: FieldMetadataType.PHONES,
};
