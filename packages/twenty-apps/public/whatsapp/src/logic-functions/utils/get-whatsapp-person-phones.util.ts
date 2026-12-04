import { type WhatsappPersonRecord } from 'src/types/whatsapp-person-record.type';

export type WhatsappPersonPhone = {
  callingCode?: string | null;
  number?: string | null;
};

export const getWhatsappPersonPhones = (
  person: Pick<WhatsappPersonRecord, 'phones'>,
): WhatsappPersonPhone[] => [
  {
    callingCode: person.phones?.primaryPhoneCallingCode,
    number: person.phones?.primaryPhoneNumber,
  },
  ...(person.phones?.additionalPhones ?? []),
];
