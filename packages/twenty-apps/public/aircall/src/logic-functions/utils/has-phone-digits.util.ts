import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

export type PersonPhones = {
  primaryPhoneNumber?: string | null;
  primaryPhoneCallingCode?: string | null;
  additionalPhones?:
    { number?: string | null; callingCode?: string | null }[] | null;
};

export const hasPhoneDigits = ({
  phones,
  digits,
}: {
  phones: PersonPhones | null | undefined;
  digits: string;
}): boolean =>
  [
    {
      number: phones?.primaryPhoneNumber,
      callingCode: phones?.primaryPhoneCallingCode,
    },
    ...(phones?.additionalPhones ?? []),
  ].some(
    ({ number, callingCode }) =>
      getPhoneDigits(callingCode) + getPhoneDigits(number) === digits,
  );
