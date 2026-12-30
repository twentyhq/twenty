import { defineField, FieldType, RelationType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: '6c0c9a42-c1bb-4d54-a6b7-46cfa7f9014b',
  type: FieldType.RELATION,
  name: 'tickets',
  label: 'Tickets',
  description: 'Deals Ticket',
  icon: 'IconList',
  options: null,
  defaultValue: null,
  isUIEditable: true,
  isNullable: true,
  isUnique: false,
  isSearchable: false,
  isAuditLogged: true,
  isLabelSyncedWithName: false,
  objectUniversalIdentifier: '86ef29e7-9fbd-4251-883c-e19d1052c2c1',
  relationTargetFieldMetadataUniversalIdentifier: 'b3887854-2c4f-42c0-9491-3aef6b2689a4',
  relationTargetObjectMetadataUniversalIdentifier: '2b6789ec-9ff6-4d36-ae49-7f43238d02fa',
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
  },
});
