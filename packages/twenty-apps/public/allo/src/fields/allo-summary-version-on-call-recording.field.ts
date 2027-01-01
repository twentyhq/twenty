import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { CALL_RECORDING_ALLO_SUMMARY_VERSION_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier:
    CALL_RECORDING_ALLO_SUMMARY_VERSION_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callRecording.universalIdentifier,
  type: FieldType.NUMBER,
  name: 'alloSummaryVersion',
  label: 'Allo summary version',
  description: 'Version of the last summary edit received from Allo.',
  icon: 'IconVersions',
  isNullable: true,
  isUIEditable: false,
});
