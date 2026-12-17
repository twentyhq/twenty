import { useCallback } from 'react';

import { type FlatViewFilter } from '@/metadata-store/types/FlatViewFilter';
import { type MetadataRequestResult } from '@/object-metadata/types/MetadataRequestResult';
import { usePerformViewEntityApiPersistOperation } from '@/views/hooks/internal/usePerformViewEntityApiPersistOperation';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { useMutation } from '@apollo/client/react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CrudOperationType } from 'twenty-shared/types';
import {
  convertViewFilterValueToString,
  CustomError,
  isDefined,
} from 'twenty-shared/utils';
import {
  type DestroyViewFilterMutationVariables,
  type UpdateViewFilterMutationVariables,
  type ViewFilterFragmentFragment,
  CreateViewFilterDocument,
  DestroyViewFilterDocument,
  UpdateViewFilterDocument,
} from '~/generated-metadata/graphql';

// Normalized like the fetch path (splitViewWithRelated) so store comparisons stay consistent
const toFlatViewFilter = ({
  __typename,
  ...viewFilter
}: ViewFilterFragmentFragment): FlatViewFilter =>
  ({
    ...viewFilter,
    value: convertViewFilterValueToString(viewFilter.value),
  }) as FlatViewFilter;

export const usePerformViewFilterApiPersist = () => {
  const [createViewFilterMutation] = useMutation(CreateViewFilterDocument);
  const [updateViewFilterMutation] = useMutation(UpdateViewFilterDocument);
  const [destroyViewFilterMutation] = useMutation(DestroyViewFilterDocument);

  const { performViewEntityApiPersistBatchOperation } =
    usePerformViewEntityApiPersistOperation('viewFilter');

  const performViewFilterApiCreate = useCallback(
    async ({ viewId, filters }: { viewId: string; filters: ViewFilter[] }) =>
      performViewEntityApiPersistBatchOperation({
        inputs: filters,
        mutate: async (filter) => {
          const result = await createViewFilterMutation({
            variables: {
              input: {
                id: filter.id,
                viewId,
                fieldMetadataId: filter.fieldMetadataId,
                value: filter.value,
                operand: filter.operand,
                viewFilterGroupId: filter.viewFilterGroupId,
                positionInViewFilterGroup: filter.positionInViewFilterGroup,
                subFieldName: filter.subFieldName ?? null,
                relationTargetFieldMetadataId:
                  filter.relationTargetFieldMetadataId ?? null,
              },
            },
          });

          const createdFilter = result.data?.createViewFilter;

          if (!isDefined(createdFilter)) {
            throw new CustomError(
              doNotTranslate('Failed to create view filter'),
              'VIEW_FILTER_CREATE_FAILED',
            );
          }

          return toFlatViewFilter(createdFilter);
        },
        applyResultToDraft: (fulfilledMutations, { addToDraft }) =>
          addToDraft({
            key: 'viewFilters',
            items: fulfilledMutations.map(({ result }) => result),
          }),
        operationType: CrudOperationType.CREATE,
      }),
    [createViewFilterMutation, performViewEntityApiPersistBatchOperation],
  );

  const performViewFilterApiUpdate = useCallback(
    async (
      updateViewFilterInputs: UpdateViewFilterMutationVariables[],
    ): Promise<
      MetadataRequestResult<
        Awaited<ReturnType<typeof updateViewFilterMutation>>[]
      >
    > =>
      performViewEntityApiPersistBatchOperation({
        inputs: updateViewFilterInputs,
        mutate: (variables) => updateViewFilterMutation({ variables }),
        applyResultToDraft: (fulfilledMutations, { updateInDraft }) =>
          updateInDraft(
            'viewFilters',
            fulfilledMutations
              .map(({ result }) => result.data?.updateViewFilter)
              .filter(isDefined)
              .map(toFlatViewFilter),
          ),
        operationType: CrudOperationType.UPDATE,
      }),
    [updateViewFilterMutation, performViewEntityApiPersistBatchOperation],
  );

  const performViewFilterApiDestroy = useCallback(
    async (
      destroyViewFilterInputs: DestroyViewFilterMutationVariables[],
    ): Promise<
      MetadataRequestResult<
        Awaited<ReturnType<typeof destroyViewFilterMutation>>[]
      >
    > =>
      performViewEntityApiPersistBatchOperation({
        inputs: destroyViewFilterInputs,
        mutate: (variables) => destroyViewFilterMutation({ variables }),
        applyResultToDraft: (fulfilledMutations, { removeFromDraft }) =>
          removeFromDraft({
            key: 'viewFilters',
            itemIds: fulfilledMutations.map(({ input }) => input.input.id),
          }),
        operationType: CrudOperationType.DESTROY,
      }),
    [destroyViewFilterMutation, performViewEntityApiPersistBatchOperation],
  );

  return {
    performViewFilterApiCreate,
    performViewFilterApiUpdate,
    performViewFilterApiDestroy,
  };
};
