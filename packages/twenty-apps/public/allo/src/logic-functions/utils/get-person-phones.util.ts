import { type PersonPhones } from 'src/logic-functions/utils/get-person-phone-digits.util';

export type PersonPhone = {
  callingCode?: string | null;
  number?: string | null;
};

export const getPersonPhones = ({ phones }: PersonPhones): PersonPhone[] => [
  {
    callingCode: phones?.primaryPhoneCallingCode,
    number: phones?.primaryPhoneNumber,
  },
  ...(phones?.additionalPhones ?? []),
];
