import { useStore } from 'jotai';
import { useCallback } from 'react';

import { type FlatViewField } from '@/metadata-store/types/FlatViewField';
import { type MetadataRequestResult } from '@/object-metadata/types/MetadataRequestResult';
import { usePerformViewEntityApiPersistOperation } from '@/views/hooks/internal/usePerformViewEntityApiPersistOperation';
import { viewFieldUpdateRequestedAtState } from '@/views/states/viewFieldUpdateRequestedAtState';
import { useMutation } from '@apollo/client/react';
import { CrudOperationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  type CreateManyViewFieldsMutationVariables,
  type DestroyViewFieldMutationVariables,
  type UpdateViewFieldMutationVariables,
  CreateManyViewFieldsDocument,
  DestroyViewFieldDocument,
  UpdateViewFieldDocument,
} from '~/generated-metadata/graphql';

export const usePerformViewFieldApiPersist = () => {
  const store = useStore();
  const [createManyViewFieldsMutation] = useMutation(
    CreateManyViewFieldsDocument,
  );
  const [updateViewFieldMutation] = useMutation(UpdateViewFieldDocument);
  const [destroyViewFieldMutation] = useMutation(DestroyViewFieldDocument);

  const {
    performViewEntityApiPersistOperation,
    performViewEntityApiPersistBatchOperation,
  } = usePerformViewEntityApiPersistOperation('viewField');

  const performViewFieldApiCreate = useCallback(
    async (
      createViewFieldInputs: CreateManyViewFieldsMutationVariables,
    ): Promise<
      MetadataRequestResult<Awaited<
        ReturnType<typeof createManyViewFieldsMutation>
      > | null>
    > => {
      if (
        !Array.isArray(createViewFieldInputs.inputs) ||
        createViewFieldInputs.inputs.length === 0
      ) {
        return {
          status: 'successful',
          response: null,
        };
      }

      return performViewEntityApiPersistOperation({
        persist: () =>
          createManyViewFieldsMutation({
            variables: createViewFieldInputs,
          }),
        applyResultToDraft: (result, { addToDraft }) =>
          addToDraft({
            key: 'viewFields',
            items: (result.data?.createManyViewFields ?? []).map(
              ({ __typename, ...viewField }) => viewField as FlatViewField,
            ),
          }),
        operationType: CrudOperationType.CREATE,
      });
    },
    [createManyViewFieldsMutation, performViewEntityApiPersistOperation],
  );

  const performViewFieldApiUpdate = useCallback(
    async (
      updateViewFieldInputs: UpdateViewFieldMutationVariables[],
    ): Promise<
      MetadataRequestResult<
        Awaited<ReturnType<typeof updateViewFieldMutation>>[]
      >
    > => {
      const requestedAt = Date.now();

      store.set(viewFieldUpdateRequestedAtState.atom, (requestedAtById) => ({
        ...requestedAtById,
        ...Object.fromEntries(
          updateViewFieldInputs.map(({ input }) => [input.id, requestedAt]),
        ),
      }));

      const result = await performViewEntityApiPersistBatchOperation({
        inputs: updateViewFieldInputs,
        mutate: (variables) => updateViewFieldMutation({ variables }),
        applyResultToDraft: (fulfilledMutations, { updateInDraft }) => {
          const requestedAtById = store.get(
            viewFieldUpdateRequestedAtState.atom,
          );

          updateInDraft(
            'viewFields',
            fulfilledMutations
              .map(({ result }) => result.data?.updateViewField)
              .filter(isDefined)
              .filter(({ id }) => requestedAtById[id] === requestedAt)
              .map(
                ({ __typename, ...viewField }) => viewField as FlatViewField,
              ),
          );
        },
        operationType: CrudOperationType.UPDATE,
      });

      store.set(viewFieldUpdateRequestedAtState.atom, (requestedAtById) =>
        Object.fromEntries(
          Object.entries(requestedAtById).filter(
            ([, latestRequestedAt]) => latestRequestedAt !== requestedAt,
          ),
        ),
      );

      return result;
    },
    [store, updateViewFieldMutation, performViewEntityApiPersistBatchOperation],
  );

  const performViewFieldApiDestroy = useCallback(
    async (
      destroyViewFieldInputs: DestroyViewFieldMutationVariables[],
    ): Promise<
      MetadataRequestResult<
        Awaited<ReturnType<typeof destroyViewFieldMutation>>[]
      >
    > =>
      performViewEntityApiPersistBatchOperation({
        inputs: destroyViewFieldInputs,
        mutate: (variables) => destroyViewFieldMutation({ variables }),
        applyResultToDraft: (fulfilledMutations, { removeFromDraft }) =>
          removeFromDraft({
            key: 'viewFields',
            itemIds: fulfilledMutations.map(({ input }) => input.input.id),
          }),
        operationType: CrudOperationType.DESTROY,
      }),
    [destroyViewFieldMutation, performViewEntityApiPersistBatchOperation],
  );

  return {
    performViewFieldApiCreate,
    performViewFieldApiUpdate,
    performViewFieldApiDestroy,
  };
};
