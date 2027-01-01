import { useQuery } from '@apollo/client/react';
import { useCallback, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CORE_WEBHOOK_TABLE_COLUMNS } from '@/object-core/webhooks/constants/CoreWebhookTableColumns';
import { coreWebhooksFilterSettingsState } from '@/object-core/webhooks/states/coreWebhooksFilterSettingsState';
import { isCoreWebhookMatchingFilterSettings } from '@/object-core/webhooks/utils/isCoreWebhookMatchingFilterSettings';
import { useSortedCoreObjects } from '@/object-core/hooks/useSortedCoreObjects';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { GetWebhooksDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

export const CORE_WEBHOOKS_TABLE_ID = 'coreWebhooks';

export const useCoreWebhooks = ({ tableId }: { tableId: string }) => {
  const { data, loading, error, refetch } = useQuery(GetWebhooksDocument, {
    fetchPolicy: 'cache-and-network',
  });

  const coreWebhooksFilterSettings = useAtomStateValue(
    coreWebhooksFilterSettingsState,
  );

  const rows = useMemo(
    () =>
      (data?.webhooks ?? []).filter((webhook) =>
        isCoreWebhookMatchingFilterSettings({
          webhook,
          filterSettings: coreWebhooksFilterSettings,
        }),
      ),
    [data?.webhooks, coreWebhooksFilterSettings],
  );

  const refetchCoreWebhooks = useCallback(() => {
    void refetch().catch(logError);
  }, [refetch]);

  return {
    refetchCoreWebhooks,
    error,
    coreWebhooks: useSortedCoreObjects({
      tableId,
      columns: CORE_WEBHOOK_TABLE_COLUMNS,
      items: rows,
    }),
    isInitialLoading: loading && !isDefined(data),
  };
};
