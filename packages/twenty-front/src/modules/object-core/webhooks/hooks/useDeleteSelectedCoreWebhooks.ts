import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';

import { useDeleteSelectedCoreObjects } from '@/object-core/hooks/useDeleteSelectedCoreObjects';
import { coreWebhooksFilterSettingsState } from '@/object-core/webhooks/states/coreWebhooksFilterSettingsState';
import { coreWebhooksSelectionState } from '@/object-core/webhooks/states/coreWebhooksSelectionState';
import {
  DeleteWebhookDocument,
  GetWebhooksDocument,
} from '~/generated-metadata/graphql';

export const useDeleteSelectedCoreWebhooks = () => {
  const { t } = useLingui();
  const [deleteWebhook] = useMutation(DeleteWebhookDocument);

  const { deleteSelected, selectedIds } = useDeleteSelectedCoreObjects({
    selectionState: coreWebhooksSelectionState,
    filterSettingsState: coreWebhooksFilterSettingsState,
    deleteOne: (id) => deleteWebhook({ variables: { id } }),
    queryToRefetch: GetWebhooksDocument,
    getSeveralFailuresMessage: ({ failedCount, selectedCount }) =>
      t`Failed to delete ${failedCount} of ${selectedCount} webhooks`,
  });

  return {
    deleteSelectedCoreWebhooks: deleteSelected,
    selectedCoreWebhookIds: selectedIds,
  };
};
