import { defineField, FieldType, RelationType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: '79a4cd8a-70cd-4cae-b81d-f6d44ad9fb88',
  type: FieldType.RELATION,
  name: 'caredForPets',
  label: 'Cared For Pets',
  description: 'Companies Pet Care Agreement',
  icon: 'IconPaw',
  options: null,
  defaultValue: null,
  isUIEditable: true,
  isNullable: true,
  isUnique: false,
  isSearchable: false,
  isAuditLogged: true,
  isLabelSyncedWithName: false,
  objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
  relationTargetFieldMetadataUniversalIdentifier: '0fbd85f6-787e-487a-906b-f724649da156',
  relationTargetObjectMetadataUniversalIdentifier: '7c4cded9-1e61-46da-9334-3202ee8fcd44',
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
    junctionTargetFieldUniversalIdentifier: '0717b4ae-fc1a-40dd-9b60-baeacf83e04d',
  },
});
