import { CoreApiClient } from 'twenty-client-sdk/core';

export const setPersonMessengerProfile = async ({
  personId,
  handle,
}: {
  personId: string;
  handle: string;
}): Promise<void> => {
  await new CoreApiClient({ runAs: 'application' }).mutation({
    updatePerson: {
      __args: {
        id: personId,
        data: { messengerProfile: { primaryLinkUrl: handle } },
      },
      id: true,
    },
  });
};
