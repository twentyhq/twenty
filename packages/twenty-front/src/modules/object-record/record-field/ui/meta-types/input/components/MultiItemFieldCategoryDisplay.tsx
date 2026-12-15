import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { SelectDisplay } from '@/ui/field/display/components/SelectDisplay/SelectDisplay';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.span`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
  width: 100%;
`;

const StyledValue = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
`;

const StyledCategory = styled.span`
  display: flex;
  flex-shrink: 0;
`;

type MultiItemFieldCategoryDisplayProps = {
  children: ReactNode;
  category?: FieldMetadataItemOption;
};

export const MultiItemFieldCategoryDisplay = ({
  children,
  category,
}: MultiItemFieldCategoryDisplayProps) => (
  <StyledContainer>
    <StyledValue>{children}</StyledValue>
    {isDefined(category) && (
      <StyledCategory>
        <SelectDisplay color={category.color} label={category.label} />
      </StyledCategory>
    )}
  </StyledContainer>
);
