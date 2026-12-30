import { defineField, FieldType, RelationType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: '7b69d699-147d-43e2-b5a3-9d0ba20daa30',
  type: FieldType.RELATION,
  name: 'caredForPets',
  label: 'Cared For Pets',
  description: 'People Pet Care Agreement',
  icon: 'IconPaw',
  options: null,
  defaultValue: null,
  isUIEditable: true,
  isNullable: true,
  isUnique: false,
  isSearchable: false,
  isAuditLogged: true,
  isLabelSyncedWithName: false,
  objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
  relationTargetFieldMetadataUniversalIdentifier: '1ef8e98c-cd26-4833-bc32-3f7df1c20930',
  relationTargetObjectMetadataUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
    junctionTargetFieldUniversalIdentifier: '0717b4ae-fc1a-40dd-9b60-baeacf83e04d',
  },
});
