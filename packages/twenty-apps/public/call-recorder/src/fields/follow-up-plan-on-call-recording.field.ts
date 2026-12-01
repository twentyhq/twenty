import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { CALL_RECORDING_FOLLOW_UP_PLAN_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineField({
  universalIdentifier: CALL_RECORDING_FOLLOW_UP_PLAN_FIELD_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callRecording.universalIdentifier,
  type: FieldType.RAW_JSON,
  name: 'followUpPlan',
  label: 'Follow-up Plan',
  description:
    'The follow-up actions proposed to each member in their call recap, planned once per recording so a retried recap proposes the same ones.',
  icon: 'IconCheckbox',
  isNullable: true,
  isUIEditable: false,
});
