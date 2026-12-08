import { type InboxTriageCounts as InboxTriageCountsRow } from '~/generated-metadata/graphql';

export type InboxTriageCounts = Omit<InboxTriageCountsRow, '__typename'>;
