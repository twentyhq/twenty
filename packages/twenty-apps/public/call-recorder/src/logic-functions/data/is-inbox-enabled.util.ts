import { type MetadataApiClient } from 'twenty-client-sdk/metadata';

import { INBOX_FEATURE_FLAG_KEY } from 'src/logic-functions/constants/inbox-feature-flag-key';

// Once Inbox leaves Labs the server stops returning its flag, so only an explicit off counts.
export const isInboxEnabled = async ({
  metadataClient,
}: {
  metadataClient: Pick<MetadataApiClient, 'query'>;
}): Promise<boolean> => {
  const { currentWorkspace } = await metadataClient.query({
    currentWorkspace: { featureFlags: { key: true, value: true } },
  });

  const inboxFeatureFlag = (currentWorkspace.featureFlags ?? []).find(
    ({ key }) => key === INBOX_FEATURE_FLAG_KEY,
  );

  return inboxFeatureFlag?.value !== false;
};
