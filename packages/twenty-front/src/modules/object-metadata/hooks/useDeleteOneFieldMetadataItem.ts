import { useMutation } from '@apollo/client/react';
import { DeleteOneFieldMetadataItemDocument } from '~/generated-metadata/graphql';

import { mainPanePageInstanceIdSelector } from '@/pane-page/states/selectors/mainPanePageInstanceIdSelector';
import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { type MetadataRequestResult } from '@/object-metadata/types/MetadataRequestResult';
import { recordIndexGroupAggregateFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupAggregateFieldMetadataItemComponentState';
import { recordIndexGroupAggregateOperationComponentState } from '@/object-record/record-index/states/recordIndexGroupAggregateOperationComponentState';
import { AggregateOperations } from '@/object-record/record-table/constants/AggregateOperations';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { CrudOperationType } from 'twenty-shared/types';
import { useToast } from 'twenty-ui/components/feedback';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';

export const useDeleteOneFieldMetadataItem = () => {
  const { t } = useLingui();
  const [deleteOneFieldMetadataItemMutation] = useMutation(
    DeleteOneFieldMetadataItemDocument,
  );

  const { handleMetadataError } = useMetadataErrorHandler();
  const { enqueueToast } = useToast();
  const { removeFromDraft, applyChanges } = useUpdateMetadataStoreDraft();

  const store = useStore();

  const resetRecordIndexKanbanAggregateOperation = (idToDelete: string) => {
    const instanceId = store.get(mainPanePageInstanceIdSelector.atom);
    const recordIndexGroupAggregateFieldMetadataItemAtom =
      recordIndexGroupAggregateFieldMetadataItemComponentState.atomFamily({
        instanceId,
      });

    if (
      store.get(recordIndexGroupAggregateFieldMetadataItemAtom)?.id !==
      idToDelete
    ) {
      return;
    }

    store.set(
      recordIndexGroupAggregateOperationComponentState.atomFamily({
        instanceId,
      }),
      AggregateOperations.COUNT,
    );
    store.set(recordIndexGroupAggregateFieldMetadataItemAtom, null);
  };

  const deleteOneFieldMetadataItem = async ({
    idToDelete,
  }: {
    idToDelete: string;
  }): Promise<
    MetadataRequestResult<
      Awaited<ReturnType<typeof deleteOneFieldMetadataItemMutation>>
    >
  > => {
    try {
      const response = await deleteOneFieldMetadataItemMutation({
        variables: {
          idToDelete,
        },
      });

      removeFromDraft({ key: 'fieldMetadataItems', itemIds: [idToDelete] });
      applyChanges();

      // TODO: see if we can remove this line altogether
      resetRecordIndexKanbanAggregateOperation(idToDelete);

      return {
        status: 'successful',
        response,
      };
    } catch (error) {
      if (CombinedGraphQLErrors.is(error)) {
        handleMetadataError(error, {
          primaryMetadataName: 'fieldMetadata',
          operationType: CrudOperationType.DELETE,
        });
      } else {
        enqueueToast({ status: 'error', children: t`An error occurred.` });
      }

      return {
        status: 'failed',
        error,
      };
    }
  };

  return {
    deleteOneFieldMetadataItem,
  };
};
