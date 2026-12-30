import { defineField, FieldType } from 'twenty-sdk/define';

export default defineField({
  universalIdentifier: '3b7bab2c-e4ab-4f66-9f0b-dab84bf95697',
  type: FieldType.PHONES,
  name: 'whatsapp',
  label: 'Whatsapp',
  description: 'Contact\'s Whatsapp Number',
  icon: 'IconBrandWhatsapp',
  options: null,
  defaultValue: {
    additionalPhones: null,
    primaryPhoneNumber: null,
    primaryPhoneCallingCode: '\'+33\'',
    primaryPhoneCountryCode: '\'FR\'',
  },
  isUIEditable: true,
  isNullable: false,
  isUnique: false,
  isSearchable: false,
  isAuditLogged: true,
  isLabelSyncedWithName: false,
  objectUniversalIdentifier: '20202020-e674-48e5-a542-72570eee7213',
  universalSettings: null,
  formula: null,
});
