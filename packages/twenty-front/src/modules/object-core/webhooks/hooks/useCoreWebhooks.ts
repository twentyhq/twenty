import { useQuery } from '@apollo/client/react';
import { useCallback, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CORE_WEBHOOK_TABLE_COLUMNS } from '@/object-core/webhooks/constants/CoreWebhookTableColumns';
import { coreWebhooksFilterSettingsState } from '@/object-core/webhooks/states/coreWebhooksFilterSettingsState';
import { type CoreWebhookTableRow } from '@/object-core/webhooks/types/CoreWebhookTableRow';
import { isCoreWebhookMatchingFilterSettings } from '@/object-core/webhooks/utils/isCoreWebhookMatchingFilterSettings';
import { useSortedArray } from '@/ui/layout/table/hooks/useSortedArray';
import { type TableFieldMetadata } from '@/ui/layout/table/types/TableFieldMetadata';
import { type TableSortValue } from '@/ui/layout/table/types/TableSortValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { GetWebhooksDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

export const CORE_WEBHOOKS_TABLE_ID = 'coreWebhooks';

export const CORE_WEBHOOKS_INITIAL_SORT: TableSortValue = {
  fieldName: 'updatedAt',
  direction: 'desc',
};

const CORE_WEBHOOKS_SORTABLE_FIELDS = CORE_WEBHOOK_TABLE_COLUMNS.flatMap(
  ({ fieldName, fieldLabel, fieldType, align }) =>
    isDefined(fieldType) ? [{ fieldName, fieldLabel, fieldType, align }] : [],
) satisfies TableFieldMetadata<CoreWebhookTableRow>[];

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

  const tableMetadata = useMemo(
    () => ({
      tableId,
      fields: CORE_WEBHOOKS_SORTABLE_FIELDS,
      initialSort: CORE_WEBHOOKS_INITIAL_SORT,
    }),
    [tableId],
  );

  const refetchCoreWebhooks = useCallback(() => {
    void refetch().catch(logError);
  }, [refetch]);

  return {
    refetchCoreWebhooks,
    error,
    coreWebhooks: useSortedArray(rows, tableMetadata),
    isInitialLoading: loading && !isDefined(data),
  };
};
