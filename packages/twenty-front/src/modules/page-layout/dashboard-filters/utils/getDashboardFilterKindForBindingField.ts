import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';
import { getDashboardFilterBindingFilteredField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterBindingFilteredField';
import { getDashboardFilterKindForField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForField';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isExpectedSubFieldName } from 'twenty-shared/utils';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

export const getDashboardFilterKindForBindingField = ({
  bindingField,
  fieldMetadataItemByIdMap,
  workspaceMemberObjectMetadataId,
}: {
  bindingField: DashboardFilterBindingField;
  fieldMetadataItemByIdMap: Map<
    string,
    Pick<FieldMetadataItem, 'type' | 'relation' | 'isActive'>
  >;
  workspaceMemberObjectMetadataId: string;
}): DashboardFilterKind | undefined => {
  const filteredFieldMetadataItem = getDashboardFilterBindingFilteredField({
    bindingField,
    fieldMetadataItemByIdMap,
  });

  if (!isDefined(filteredFieldMetadataItem)) {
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
