import { defineField, FieldType, RelationType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: '59837b5e-4379-4616-9203-9714c6ba3d50',
  type: FieldType.RELATION,
  name: 'previousEmployees',
  label: 'Previous Employees',
  description: 'Companies tied to the Employment History',
  icon: 'IconUser',
  options: null,
  defaultValue: null,
  isUIEditable: true,
  isNullable: true,
  isUnique: false,
  isSearchable: false,
  isAuditLogged: true,
  isLabelSyncedWithName: false,
  objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
  relationTargetFieldMetadataUniversalIdentifier: 'bb35d092-0706-4e81-b20d-852f5d6baae5',
  relationTargetObjectMetadataUniversalIdentifier: '3d51771c-9c04-4914-a1b4-efaab4a95bf2',
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
    junctionTargetFieldUniversalIdentifier: '1f8af957-3901-4972-ab58-ccb4cf1a10af',
  },
});
