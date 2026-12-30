import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: '15657d79-bc25-4d07-a93d-b00fb1362552',
  type: FieldType.RATING,
  name: 'performanceRating',
  label: 'Performance Rating',
  description: 'Person\'s Performance Rating',
  icon: 'IconStars',
  options: [
    {
      id: '72fe6441-c657-43fa-bdc9-59701f561ba2',
      value: 'RATING_1',
      label: '1',
      position: 0,
    },
    {
      id: '01fd0fb3-245a-48c3-a2d0-812df7edc874',
      value: 'RATING_2',
      label: '2',
      position: 1,
    },
    {
      id: '79168fd5-8cdb-4074-8672-abc17a686eaf',
      value: 'RATING_3',
      label: '3',
      position: 2,
    },
    {
      id: '5a3b9838-a9de-44fd-b66f-e38b02d78871',
      value: 'RATING_4',
      label: '4',
      position: 3,
    },
    {
      id: '632c4c99-befa-4f26-899c-a82b076dce94',
      value: 'RATING_5',
      label: '5',
      position: 4,
    },
  ],
  defaultValue: null,
  isUIEditable: true,
  isNullable: true,
  isUnique: false,
  isSearchable: false,
  isAuditLogged: true,
  isLabelSyncedWithName: false,
  objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
  universalSettings: null,
  formula: null,
});
