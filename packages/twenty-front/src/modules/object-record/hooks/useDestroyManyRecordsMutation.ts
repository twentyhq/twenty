import { generateManyRecordsByFilterMutation } from '@/object-record/utils/generateManyRecordsByFilterMutation';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { EMPTY_MUTATION } from '@/object-record/constants/EmptyMutation';
import { getDestroyManyRecordsMutationResponseField } from '@/object-record/utils/getDestroyManyRecordsMutationResponseField';
import { isDefined } from 'twenty-shared/utils';

export const useDestroyManyRecordsMutation = ({
  objectNameSingular,
}: {
  objectNameSingular: string;
}) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  if (!isDefined(objectMetadataItem)) {
    return { destroyManyRecordsMutation: EMPTY_MUTATION };
  }

  const destroyManyRecordsMutation = generateManyRecordsByFilterMutation({
    objectMetadataItem,
    operationName: 'DestroyMany',
    mutationResponseField: getDestroyManyRecordsMutationResponseField(
      objectMetadataItem.namePlural,
    ),
  });

  return {
    destroyManyRecordsMutation,
  };
};
