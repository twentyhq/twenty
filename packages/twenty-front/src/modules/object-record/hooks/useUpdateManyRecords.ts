import { apiConfigState } from '@/client-config/states/apiConfigState';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { useUpdateManyRecordsMutation } from '@/object-record/hooks/useUpdateManyRecordsMutation';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getUpdateManyRecordsMutationResponseField } from '@/object-record/utils/getUpdateManyRecordsMutationResponseField';
import { sanitizeRecordInput } from '@/object-record/utils/sanitizeRecordInput';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { sleep } from '~/utils/sleep';

const DELAY_BETWEEN_REQUESTS_MS = 50;

type UseUpdateManyRecordsProps = {
  objectNameSingular: string;
};

export type UpdateManyRecordsProps<T extends ObjectRecord = ObjectRecord> = {
  recordIdsToUpdate: string[];
  updateOneRecordInput: Partial<Omit<T, 'id'>>;
  abortSignal?: AbortSignal;
};

export const useUpdateManyRecords = <T extends ObjectRecord = ObjectRecord>({
  objectNameSingular,
}: UseUpdateManyRecordsProps) => {
  const apiConfig = useAtomStateValue(apiConfigState);

  const mutationPageSize =
    apiConfig?.mutationMaximumAffectedRecords ?? DEFAULT_MUTATION_BATCH_SIZE;

  const apolloCoreClient = useApolloCoreClient();

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const { updateManyRecordsMutation } = useUpdateManyRecordsMutation({
    objectNameSingular,
  });

  const mutationResponseField = getUpdateManyRecordsMutationResponseField(
    objectMetadataItem.namePlural,
  );

  const updateManyRecords = async ({
    recordIdsToUpdate,
    updateOneRecordInput,
    abortSignal,
  }: UpdateManyRecordsProps<T>) => {
    const numberOfBatches = Math.ceil(
      recordIdsToUpdate.length / mutationPageSize,
    );
    const updatedRecords: ObjectRecord[] = [];

    for (let batchIndex = 0; batchIndex < numberOfBatches; batchIndex++) {
      const batchedIdsToUpdate = recordIdsToUpdate.slice(
        batchIndex * mutationPageSize,
        (batchIndex + 1) * mutationPageSize,
      );

      const sanitizedInput = sanitizeRecordInput({
        objectMetadataItem,
        recordInput: updateOneRecordInput,
      });

      const updatedRecordsResponse = await apolloCoreClient.mutate<
        Record<string, ObjectRecord[]>
      >({
        mutation: updateManyRecordsMutation,
        variables: {
          filter: { id: { in: batchedIdsToUpdate } },
          data: sanitizedInput,
        },
        context: {
          fetchOptions: {
            signal: abortSignal,
          },
        },
      });

      const updatedRecordsForThisBatch =
        updatedRecordsResponse.data?.[mutationResponseField] ?? [];
      updatedRecords.push(...updatedRecordsForThisBatch);

      await sleep(DELAY_BETWEEN_REQUESTS_MS);
    }

    return updatedRecords;
  };

  return { updateManyRecords };
};
