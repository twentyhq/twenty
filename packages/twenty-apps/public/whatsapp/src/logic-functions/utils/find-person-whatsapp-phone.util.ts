import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { getWhatsappPersonPhones } from 'src/logic-functions/utils/get-whatsapp-person-phones.util';
import { type WhatsappPersonRecord } from 'src/types/whatsapp-person-record.type';

// WhatsApp needs the international number, so a phone without its calling code is skipped
export const findPersonWhatsappPhone = async (
  personId: string,
): Promise<string | null> => {
  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: { filter: { id: { eq: personId } }, first: 1 },
      edges: {
        node: {
          id: true,
          phones: {
            primaryPhoneNumber: true,
            primaryPhoneCallingCode: true,
            additionalPhones: { number: true, callingCode: true },
          },
        },
      },
    },
  });

  const [person] = (people?.edges ?? []).map(
    (edge: { node: WhatsappPersonRecord }) => edge.node,
  );

  if (!isDefined(person)) {
    return null;
  }

  const phone = getWhatsappPersonPhones(person).find(
    ({ callingCode, number }) =>
      isNonEmptyString(callingCode) && isNonEmptyString(number),
  );

  return isDefined(phone) ? `${phone.callingCode}${phone.number}` : null;
};
