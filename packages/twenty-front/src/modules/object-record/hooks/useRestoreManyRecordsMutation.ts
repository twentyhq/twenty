import { generateManyRecordsByFilterMutation } from '@/object-record/utils/generateManyRecordsByFilterMutation';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { EMPTY_MUTATION } from '@/object-record/constants/EmptyMutation';
import { getRestoreManyRecordsMutationResponseField } from '@/object-record/utils/getRestoreManyRecordsMutationResponseField';
import { isDefined } from 'twenty-shared/utils';

export const useRestoreManyRecordsMutation = ({
  objectNameSingular,
}: {
  objectNameSingular: string;
}) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  if (!isDefined(objectMetadataItem)) {
    return { restoreManyRecordsMutation: EMPTY_MUTATION };
  }

  const restoreManyRecordsMutation = generateManyRecordsByFilterMutation({
    objectMetadataItem,
    operationName: 'RestoreMany',
    mutationResponseField: getRestoreManyRecordsMutationResponseField(
      objectMetadataItem.namePlural,
    ),
  });

  return {
    restoreManyRecordsMutation,
  };
};
