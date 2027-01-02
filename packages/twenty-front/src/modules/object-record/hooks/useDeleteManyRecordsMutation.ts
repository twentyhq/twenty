import { generateManyRecordsByFilterMutation } from '@/object-record/utils/generateManyRecordsByFilterMutation';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { EMPTY_MUTATION } from '@/object-record/constants/EmptyMutation';
import { getDeleteManyRecordsMutationResponseField } from '@/object-record/utils/getDeleteManyRecordsMutationResponseField';
import { isDefined } from 'twenty-shared/utils';

export const useDeleteManyRecordsMutation = ({
  objectNameSingular,
}: {
  objectNameSingular: string;
}) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  if (!isDefined(objectMetadataItem)) {
    return { deleteManyRecordsMutation: EMPTY_MUTATION };
  }

  const deleteManyRecordsMutation = generateManyRecordsByFilterMutation({
    objectMetadataItem,
    operationName: 'DeleteMany',
    mutationResponseField: getDeleteManyRecordsMutationResponseField(
      objectMetadataItem.namePlural,
    ),
  });

  return {
    deleteManyRecordsMutation,
  };
};
