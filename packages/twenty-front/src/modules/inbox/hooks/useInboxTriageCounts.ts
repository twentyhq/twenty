import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { inboxViewTriageCountsState } from '@/inbox/states/inboxViewTriageCountsState';
import { type InboxTriageCounts } from '@/inbox/types/InboxTriageCounts';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useInboxTriageCounts = (): InboxTriageCounts => {
  const isInboxViewsEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_INBOX_VIEWS_ENABLED,
  );
  const { triageCounts } = useInboxAttention();
  const inboxViewTriageCounts = useAtomStateValue(inboxViewTriageCountsState);

  return isInboxViewsEnabled ? inboxViewTriageCounts : triageCounts;
};
