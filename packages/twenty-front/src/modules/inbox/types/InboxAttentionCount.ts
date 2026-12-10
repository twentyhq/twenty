import { type InboxAttentionCount as InboxAttentionCountRow } from '~/generated-metadata/graphql';

export type InboxAttentionCount = Pick<
  InboxAttentionCountRow,
  'count' | 'level'
>;
