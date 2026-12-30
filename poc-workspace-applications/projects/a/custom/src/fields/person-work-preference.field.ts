import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: 'c751b1c6-ea44-4726-86e6-c28d48b357d8',
  type: FieldType.MULTI_SELECT,
  name: 'workPreference',
  label: 'Work Preference',
  description: 'Person\'s Work Preference',
  icon: 'IconHome',
  options: [
    {
      id: '0ab72128-871a-4c63-b609-5eb4fb93e93c',
      value: 'ON_SITE',
      label: 'On-Site',
      position: 0,
      color: 'green',
    },
    {
      id: '2b36d738-a002-4596-b3a8-d9c48c6048fb',
      value: 'HYBRID',
      label: 'Hybrid',
      position: 1,
      color: 'turquoise',
    },
    {
      id: '5c9739f3-67e4-4f91-ac36-d5d8bcaa16c1',
      value: 'REMOTE_WORK',
      label: 'Remote Work',
      position: 2,
      color: 'sky',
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
