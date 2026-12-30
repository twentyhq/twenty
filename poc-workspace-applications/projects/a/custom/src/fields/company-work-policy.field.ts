import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: '28539357-5bbc-402e-b186-63f7e2e9d1fb',
  type: FieldType.MULTI_SELECT,
  name: 'workPolicy',
  label: 'Work Policy',
  description: 'Company\'s Work Policy',
  icon: 'IconHome',
  options: [
    {
      id: 'd0eac779-705d-49c5-bdda-4177087cbc23',
      value: 'ON_SITE',
      label: 'On-Site',
      position: 0,
      color: 'green',
    },
    {
      id: '0363f32f-9831-4bb4-aae4-6e87ee56d884',
      value: 'HYBRID',
      label: 'Hybrid',
      position: 1,
      color: 'turquoise',
    },
    {
      id: '58b1278b-ef38-486d-b7e7-0279b53ca691',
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
  objectUniversalIdentifier: '20202020-b374-4779-a561-80086cb2e17f',
  universalSettings: null,
  formula: null,
});
