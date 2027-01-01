import { type InboxChannelSharingFieldsFragment } from '~/generated-metadata/graphql';

export const getShareIdsWithoutAiAccess = (
  shares: Pick<
    InboxChannelSharingFieldsFragment['shares'][number],
    'id' | 'hasAiAccess'
  >[],
): string[] =>
  shares.filter(({ hasAiAccess }) => !hasAiAccess).map(({ id }) => id);
