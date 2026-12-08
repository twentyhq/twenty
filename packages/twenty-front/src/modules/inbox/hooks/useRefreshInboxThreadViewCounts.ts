import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { useCanSyncInbox } from '@/inbox/hooks/useCanSyncInbox';
import { inboxChannelSummariesState } from '@/inbox/states/inboxChannelSummariesState';
import { inboxThreadViewCountsState } from '@/inbox/states/inboxThreadViewCountsState';
import { inboxViewTriageCountsState } from '@/inbox/states/inboxViewTriageCountsState';
import { inboxSelectedChannelViewSelector } from '@/inbox/states/selectors/inboxSelectedChannelViewSelector';
import { inboxSummaryViewIdsSelector } from '@/inbox/states/selectors/inboxSummaryViewIdsSelector';
import { computeInboxChannelSummariesFromViewCounts } from '@/inbox/utils/computeInboxChannelSummariesFromViewCounts';
import { computeInboxCountedViewIds } from '@/inbox/utils/computeInboxCountedViewIds';
import { computeInboxTriageCountsFromViewCounts } from '@/inbox/utils/computeInboxTriageCountsFromViewCounts';
import { generateInboxThreadViewCountQuery } from '@/inbox/utils/generateInboxThreadViewCountQuery';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';
import { logError } from '~/utils/logError';

type InboxThreadViewCountQueryResult = Record<string, { totalCount: number }>;

export const useRefreshInboxThreadViewCounts = () => {
  const apolloCoreClient = useApolloCoreClient();
  const store = useStore();
  const canSyncInbox = useCanSyncInbox();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const isInboxViewsEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_INBOX_VIEWS_ENABLED,
  );

  const canCountInboxThreadViews =
    canSyncInbox && isAiChatInboxEnabled && isInboxViewsEnabled;

  const refreshInboxThreadViewCounts = useCallback(async () => {
    if (!canCountInboxThreadViews) {
      return;
    }

    const inboxThreadObjectMetadataItem = store.get(
      aiChatThreadObjectMetadataItemSelector.atom,
    );

    if (!isDefined(inboxThreadObjectMetadataItem)) {
      return;
    }

    const inboxSummaryViewIds = store.get(inboxSummaryViewIdsSelector.atom);
    const countedViewIds = computeInboxCountedViewIds({
      inboxSummaryViewIds,
      selectedChannelId: store.get(inboxSelectedChannelViewSelector.atom)
        ?.channelId,
    });
    const query = generateInboxThreadViewCountQuery(
      inboxThreadObjectMetadataItem,
    );

    const fetchInboxThreadViewCount = async (viewId: string) => {
      try {
        const { data } =
          await apolloCoreClient.query<InboxThreadViewCountQueryResult>({
            query,
            variables: { viewId },
            fetchPolicy: 'network-only',
          });

        return data?.[inboxThreadObjectMetadataItem.namePlural]?.totalCount;
      } catch (error) {
        logError(error);

        return undefined;
      }
    };

    // The record API refuses the same root field twice in one document, so each count is its own request
    const fetchedCounts = await Promise.all(
      countedViewIds.map(fetchInboxThreadViewCount),
    );

    const previousInboxThreadViewCounts = store.get(
      inboxThreadViewCountsState.atom,
    );
    const inboxThreadViewCounts = { ...previousInboxThreadViewCounts };

    for (const [index, viewId] of countedViewIds.entries()) {
      const fetchedCount = fetchedCounts[index];

      if (isDefined(fetchedCount)) {
        inboxThreadViewCounts[viewId] = fetchedCount;
      }
    }

    if (!isDeeplyEqual(previousInboxThreadViewCounts, inboxThreadViewCounts)) {
      store.set(inboxThreadViewCountsState.atom, inboxThreadViewCounts);
    }

    const inboxViewTriageCounts = computeInboxTriageCountsFromViewCounts({
      personalViewIds: inboxSummaryViewIds.personal,
      inboxThreadViewCounts,
    });

    if (
      !isDeeplyEqual(
        store.get(inboxViewTriageCountsState.atom),
        inboxViewTriageCounts,
      )
    ) {
      store.set(inboxViewTriageCountsState.atom, inboxViewTriageCounts);
    }

    const inboxChannelSummaries = computeInboxChannelSummariesFromViewCounts({
      channelViewIdsByChannelId: inboxSummaryViewIds.byChannelId,
      inboxThreadViewCounts,
    });

    if (
      !isDeeplyEqual(
        store.get(inboxChannelSummariesState.atom),
        inboxChannelSummaries,
      )
    ) {
      store.set(inboxChannelSummariesState.atom, inboxChannelSummaries);
    }
  }, [apolloCoreClient, canCountInboxThreadViews, store]);

  return { refreshInboxThreadViewCounts };
};
