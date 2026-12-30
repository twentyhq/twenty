import { defineField, FieldType, RelationType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: 'cf3fce54-f5d7-444e-976a-dae35f737cde',
  type: FieldType.RELATION,
  name: 'previousCompanies',
  label: 'Previous Companies',
  description: 'People tied to the Employment History',
  icon: 'IconBuildingSkyscraper',
  options: null,
  defaultValue: null,
  isUIEditable: true,
  isNullable: true,
  isUnique: false,
  isSearchable: false,
  isAuditLogged: true,
  isLabelSyncedWithName: false,
  objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
  relationTargetFieldMetadataUniversalIdentifier: '1f8af957-3901-4972-ab58-ccb4cf1a10af',
  relationTargetObjectMetadataUniversalIdentifier: '3d51771c-9c04-4914-a1b4-efaab4a95bf2',
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
    junctionTargetFieldUniversalIdentifier: 'bb35d092-0706-4e81-b20d-852f5d6baae5',
  },
});
