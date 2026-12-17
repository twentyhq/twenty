import { FieldCategoryIcon } from '@/object-record/record-field/ui/components/FieldCategoryIcon';
import { styled } from '@linaria/react';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

// Keeps uncategorized values aligned with categorized ones
const StyledEmptySlot = styled.span`
  flex-shrink: 0;
  width: calc(${themeCssVariables.icon.size.md} * 1px);
`;

type MultiItemFieldCategorySlotProps = {
  category?: FieldMetadataCategoryOption;
};

export const MultiItemFieldCategorySlot = ({
  category,
}: MultiItemFieldCategorySlotProps) =>
  isDefined(category) ? (
    <FieldCategoryIcon category={category} />
  ) : (
    <StyledEmptySlot />
  );
