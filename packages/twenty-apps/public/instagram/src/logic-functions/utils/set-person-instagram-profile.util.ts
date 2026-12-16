import { CoreApiClient } from 'twenty-client-sdk/core';

export const setPersonInstagramProfile = async ({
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
        data: { instagramProfile: { primaryLinkUrl: handle } },
      },
      id: true,
    },
  });
};
