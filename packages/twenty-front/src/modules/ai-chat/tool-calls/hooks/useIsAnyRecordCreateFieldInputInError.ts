import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { recordFieldInputIsFieldInErrorComponentState } from '@/object-record/record-field/ui/states/recordFieldInputIsFieldInErrorComponentState';
import { getRecordFormFieldInputInstanceId } from '@/object-record/record-form/utils/getRecordFormFieldInputInstanceId';

export const useIsAnyRecordCreateFieldInputInError = ({
  toolCallId,
  objectNameSingular,
}: {
  toolCallId: string;
  objectNameSingular?: string;
}) => {
  const store = useStore();
  const { objectMetadataItems } = useObjectMetadataItems();
  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.nameSingular === objectNameSingular,
  );

  return (values: Record<string, unknown>) => {
    if (!isDefined(objectMetadataItem)) {
      return false;
    }

    const argumentNames = Object.keys(values);

    return objectMetadataItem.fields
      .filter((fieldMetadataItem) =>
        argumentNames.includes(
          getFieldMetadataItemGqlFieldName(fieldMetadataItem),
        ),
      )
      .some((fieldMetadataItem) =>
        store.get(
          recordFieldInputIsFieldInErrorComponentState.atomFamily({
            instanceId: getRecordFormFieldInputInstanceId({
              formInstanceId: toolCallId,
              fieldMetadataId: fieldMetadataItem.id,
            }),
          }),
        ),
      );
  };
};
