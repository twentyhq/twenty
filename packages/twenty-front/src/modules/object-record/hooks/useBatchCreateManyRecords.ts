import { dispatchObjectRecordOperationBrowserEvent } from '@/browser-event/utils/dispatchObjectRecordOperationBrowserEvent';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import {
  useCreateManyRecords,
  type useCreateManyRecordsProps,
} from '@/object-record/hooks/useCreateManyRecords';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { useToast } from 'twenty-ui/components/feedback';
import { useLingui } from '@lingui/react/macro';

export const useBatchCreateManyRecords = <
  CreatedObjectRecord extends ObjectRecord = ObjectRecord,
>({
  objectNameSingular,
  recordGqlFields,
  skipPostOptimisticEffect = false,
  mutationBatchSize = DEFAULT_MUTATION_BATCH_SIZE,
  setBatchedRecordsCount,
  abortController,
}: Omit<
  useCreateManyRecordsProps,
  'shouldMatchRootQueryFilter' | 'shouldRefetchAggregateQueries'
> & {
  mutationBatchSize?: number;
  setBatchedRecordsCount?: (count: number) => void;
  abortController?: AbortController;
}) => {
  const { t } = useLingui();
  const { createManyRecords } = useCreateManyRecords({
    objectNameSingular,
    recordGqlFields,
    skipPostOptimisticEffect: skipPostOptimisticEffect,
    shouldRefetchAggregateQueries: false,
  });

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const { refetchAggregateQueries } = useRefetchAggregateQueries();

  const { enqueueToast } = useToast();
  const { formatNumber } = useNumberFormat();

  const batchCreateManyRecords = async ({
    recordsToCreate,
    upsert,
  }: {
    recordsToCreate: Partial<CreatedObjectRecord>[];
    upsert?: boolean;
  }) => {
    const numberOfBatches = Math.ceil(
      recordsToCreate.length / mutationBatchSize,
    );

    setBatchedRecordsCount?.(0);

    const allCreatedRecords = [];
    let createdRecordsCount = 0;
    try {
      for (let batchIndex = 0; batchIndex < numberOfBatches; batchIndex++) {
        const batchedRecordsToCreate = recordsToCreate.slice(
          batchIndex * mutationBatchSize,
          (batchIndex + 1) * mutationBatchSize,
        );

        createdRecordsCount =
          batchIndex + 1 === numberOfBatches
            ? recordsToCreate.length
            : (batchIndex + 1) * mutationBatchSize;

        const createdRecords = await createManyRecords({
          recordsToCreate: batchedRecordsToCreate,
          upsert,
          abortController,
        });

        setBatchedRecordsCount?.(createdRecordsCount);
        allCreatedRecords.push(...createdRecords);
      }
    } catch (error) {
      if (
        CombinedGraphQLErrors.is(error) &&
        error.message.includes('aborted')
      ) {
        const formattedCreatedRecordsCount = formatNumber(createdRecordsCount);
        enqueueToast({
          status: 'warning',
          children: t`Record creation stopped. ${formattedCreatedRecordsCount} records created.`,
          duration: 5000,
        });
      } else {
        throw error;
      }
    }

    await refetchAggregateQueries({
      objectMetadataNamePlural: objectMetadataItem.namePlural,
    });

    dispatchObjectRecordOperationBrowserEvent({
      objectMetadataItem,
      operation: { type: 'create-many' },
    });

    return allCreatedRecords;
  };

  return {
    batchCreateManyRecords,
  };
};
