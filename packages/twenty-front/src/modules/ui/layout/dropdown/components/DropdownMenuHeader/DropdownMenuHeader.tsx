import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledHeader = styled.li`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  border-top-left-radius: calc(
    ${themeCssVariables.border.radius.md} - ${themeCssVariables.spacing[1]}
  );
  border-top-right-radius: calc(
    ${themeCssVariables.border.radius.md} - ${themeCssVariables.spacing[1]}
  );
  box-sizing: content-box;
  color: ${themeCssVariables.font.color.primary};
  cursor: default;
  display: flex;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};

  height: ${themeCssVariables.spacing[6]};

  padding: ${themeCssVariables.spacing[1]};

  user-select: none;
`;

const StyledChildrenWrapper = styled.span`
  overflow: hidden;
  padding: 0 ${themeCssVariables.spacing[1]};
  text-overflow: ellipsis;
  white-space: nowrap;
`;

type DropdownMenuHeaderProps = {
  children?: React.ReactNode;
  StartComponent?: React.ReactNode;
};

export const DropdownMenuHeader = ({
  children,
  StartComponent,
}: DropdownMenuHeaderProps) => {
  return (
    <StyledHeader>
      {isDefined(StartComponent) && StartComponent}
      <StyledChildrenWrapper>{children}</StyledChildrenWrapper>
    </StyledHeader>
  );
};
