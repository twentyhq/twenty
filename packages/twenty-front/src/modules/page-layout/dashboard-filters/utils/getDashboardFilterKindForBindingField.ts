import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';
import { getDashboardFilterKindForField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForField';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isExpectedSubFieldName } from 'twenty-shared/utils';
import {
  PageLayoutFilterType,
  RelationType,
} from '~/generated-metadata/graphql';

export const getDashboardFilterKindForBindingField = ({
  bindingField,
  fieldMetadataItems,
  workspaceMemberObjectMetadataId,
}: {
  bindingField: DashboardFilterBindingField;
  fieldMetadataItems: Pick<
    FieldMetadataItem,
    'id' | 'type' | 'relation' | 'isActive'
  >[];
  workspaceMemberObjectMetadataId: string;
}): DashboardFilterKind | undefined => {
  const fieldMetadataItem = fieldMetadataItems.find(
    ({ id }) => id === bindingField.fieldMetadataId,
  );

  if (!isDefined(fieldMetadataItem) || !fieldMetadataItem.isActive) {
    return undefined;
  }

  const filteredFieldMetadataItem = !isDefined(
    bindingField.relationTargetFieldMetadataId,
  )
    ? fieldMetadataItem
    : fieldMetadataItem.relation?.type === RelationType.MANY_TO_ONE
      ? fieldMetadataItems.find(
          ({ id }) => id === bindingField.relationTargetFieldMetadataId,
        )
      : undefined;

  if (
    !isDefined(filteredFieldMetadataItem) ||
    !filteredFieldMetadataItem.isActive
  ) {
    return undefined;
  }

  if (
    !isDefined(bindingField.subFieldName) ||
    (filteredFieldMetadataItem.type === FieldMetadataType.CURRENCY &&
      isExpectedSubFieldName(
        FieldMetadataType.CURRENCY,
        'amountMicros',
        bindingField.subFieldName,
      ))
  ) {
    return getDashboardFilterKindForField(filteredFieldMetadataItem);
  }

  return filteredFieldMetadataItem.type === FieldMetadataType.ACTOR &&
    isExpectedSubFieldName(
      FieldMetadataType.ACTOR,
      'workspaceMemberId',
      bindingField.subFieldName,
    )
    ? {
        type: PageLayoutFilterType.RELATION,
        targetObjectMetadataId: workspaceMemberObjectMetadataId,
      }
    : undefined;
};
