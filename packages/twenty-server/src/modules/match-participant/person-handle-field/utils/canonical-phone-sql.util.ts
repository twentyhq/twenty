import { isDefined } from 'twenty-shared/utils';

export const canonicalPhoneSql = ({
  callingCode,
  number,
}: {
  callingCode?: string;
  number: string;
}) => {
  const phone = isDefined(callingCode)
    ? `COALESCE(${callingCode}, '') || COALESCE(${number}, '')`
    : `COALESCE(${number}, '')`;

  return `('+' || regexp_replace(${phone}, '[^0-9]', '', 'g'))`;
};
