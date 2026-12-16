import { useStore } from 'jotai';
import { useCallback } from 'react';

import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { metadataStoreInFlightUpdatesFamilyState } from '@/metadata-store/states/metadataStoreInFlightUpdatesFamilyState';
import { mapAllMetadataNameToEntityKey } from '@/metadata-store/utils/mapAllMetadataNameToEntityKey';
import { type MetadataRequestResult } from '@/object-metadata/types/MetadataRequestResult';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { t } from '@lingui/core/macro';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { type CrudOperationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

type MetadataStoreDraftUtils = Pick<
  ReturnType<typeof useUpdateMetadataStoreDraft>,
  'addToDraft' | 'updateInDraft' | 'removeFromDraft'
>;

type PerformViewEntityApiPersistOperationArgs<TResponse> = {
  persist: () => Promise<TResponse>;
  applyResultToDraft: (
    response: TResponse,
    draftUtils: MetadataStoreDraftUtils,
  ) => void;
  operationType: CrudOperationType;
};

type PerformViewEntityApiPersistBatchOperationArgs<TInput, TResult> = {
  inputs: TInput[];
  mutate: (input: TInput) => Promise<TResult>;
  applyResultToDraft: (
    fulfilledMutations: { input: TInput; result: TResult }[],
    draftUtils: MetadataStoreDraftUtils,
  ) => void;
  operationType: CrudOperationType;
  getInputItemId?: (input: TInput) => string;
};

export const usePerformViewEntityApiPersistOperation = (
  metadataName: AllMetadataName,
) => {
  const store = useStore();
  const { addToDraft, updateInDraft, removeFromDraft, applyChanges } =
    useUpdateMetadataStoreDraft();
  const entityKey = mapAllMetadataNameToEntityKey(metadataName);

  const { handleMetadataError } = useMetadataErrorHandler();
  const { enqueueToast } = useToast();

  const handlePersistError = useCallback(
    (error: unknown, operationType: CrudOperationType) => {
      if (CombinedGraphQLErrors.is(error)) {
        handleMetadataError(error, {
          primaryMetadataName: metadataName,
          operationType,
        });
      } else {
        enqueueToast({ status: 'error', children: t`An error occurred.` });
      }
    },
    [handleMetadataError, enqueueToast, metadataName],
  );

  const performViewEntityApiPersistOperation = useCallback(
    async <TResponse>({
      persist,
      applyResultToDraft,
      operationType,
    }: PerformViewEntityApiPersistOperationArgs<TResponse>): Promise<
      MetadataRequestResult<TResponse>
    > => {
      try {
        const response = await persist();

        applyResultToDraft(response, {
          addToDraft,
          updateInDraft,
          removeFromDraft,
        });
        applyChanges();

        return {
          status: 'successful',
          response,
        };
      } catch (error) {
        handlePersistError(error, operationType);

        return {
          status: 'failed',
          error,
        };
      }
    },
    [
      addToDraft,
      updateInDraft,
      removeFromDraft,
      applyChanges,
      handlePersistError,
    ],
  );

  const performViewEntityApiPersistBatchOperation = useCallback(
    async <TInput, TResult>({
      inputs,
      mutate,
      applyResultToDraft,
      operationType,
      getInputItemId,
    }: PerformViewEntityApiPersistBatchOperationArgs<TInput, TResult>): Promise<
      MetadataRequestResult<TResult[]>
    > => {
      if (inputs.length === 0) {
        return {
          status: 'successful',
          response: [],
        };
      }

      const inFlightUpdatesAtom = isDefined(entityKey)
        ? metadataStoreInFlightUpdatesFamilyState.atomFamily(entityKey)
        : undefined;
      const itemIds = isDefined(getInputItemId)
        ? inputs.map(getInputItemId)
        : undefined;
      const requestedAt = Date.now();

      if (isDefined(inFlightUpdatesAtom) && isDefined(itemIds)) {
        store.set(inFlightUpdatesAtom, (inFlightUpdates) => ({
          ...inFlightUpdates,
          ...Object.fromEntries(itemIds.map((itemId) => [itemId, requestedAt])),
        }));
      }

      const settledMutations = await Promise.allSettled(inputs.map(mutate));

      const latestInFlightUpdates =
        isDefined(inFlightUpdatesAtom) && isDefined(itemIds)
          ? store.get(inFlightUpdatesAtom)
          : undefined;

      const fulfilledMutations = settledMutations.flatMap(
        (settledMutation, index) =>
          settledMutation.status === 'fulfilled' &&
          (!isDefined(itemIds) ||
            !isDefined(latestInFlightUpdates) ||
            latestInFlightUpdates[itemIds[index]] === requestedAt)
            ? [{ input: inputs[index], result: settledMutation.value }]
            : [],
      );

      if (isDefined(latestInFlightUpdates) && isDefined(inFlightUpdatesAtom)) {
        store.set(inFlightUpdatesAtom, (inFlightUpdates) =>
          Object.fromEntries(
            Object.entries(inFlightUpdates).filter(
              ([, itemRequestedAt]) => itemRequestedAt !== requestedAt,
            ),
          ),
        );
      }

      applyResultToDraft(fulfilledMutations, {
        addToDraft,
        updateInDraft,
        removeFromDraft,
      });
      applyChanges();

      const firstRejectedMutation = settledMutations.find(
        (settledMutation) => settledMutation.status === 'rejected',
      );

      if (isDefined(firstRejectedMutation)) {
        const error = firstRejectedMutation.reason;

        handlePersistError(error, operationType);

        return {
          status: 'failed',
          error,
        };
      }

      return {
        status: 'successful',
        response: fulfilledMutations.map(({ result }) => result),
      };
    },
    [
      store,
      entityKey,
      addToDraft,
      updateInDraft,
      removeFromDraft,
      applyChanges,
      handlePersistError,
    ],
  );

  return {
    performViewEntityApiPersistOperation,
    performViewEntityApiPersistBatchOperation,
  };
};
