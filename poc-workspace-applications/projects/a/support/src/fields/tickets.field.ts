import { defineField, FieldType, RelationType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: '10bb3d27-ed13-404c-be79-73132ec6e1f8',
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
  objectUniversalIdentifier: '1ca8a65b-431e-400d-b0ff-30bfc82146cf',
  relationTargetFieldMetadataUniversalIdentifier: 'a0dea05b-fc16-4a24-b308-1bcf0b73d9b8',
  relationTargetObjectMetadataUniversalIdentifier: '87201a39-c64b-486c-bfd7-724a975cbe1a',
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
  },
});
