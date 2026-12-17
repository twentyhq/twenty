import { styled } from '@linaria/react';
import { type ReactNode, type Ref } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { type IconComponent } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledValueBox = styled.span`
  align-items: center;
  border-radius: ${themeCssVariables.border.radius.md};
  display: flex;
  min-height: ${themeCssVariables.spacing[4]};
  min-width: 0;
  overflow: hidden;
  padding: 0 ${themeCssVariables.spacing[1]};
  pointer-events: none;
`;

const StyledValueContent = styled.span`
  align-content: center;
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: inline-flex;
  min-width: 0;
  overflow: hidden;
  padding: ${themeCssVariables.spacing['0.5']} 0;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledEditButton = styled.span`
  align-items: center;
  display: none;
  flex-shrink: 0;
  pointer-events: none;
`;

const StyledButton = styled.button`
  align-items: center;
  background: none;
  border: 0;
  color: inherit;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  gap: ${themeCssVariables.spacing[1]};
  margin: 0 calc(-1 * ${themeCssVariables.spacing[1]});
  min-width: 0;
  padding: 0;
  pointer-events: auto;

  &:hover,
  &:focus-visible,
  &[data-popup-open],
  [aria-expanded='true'] > & {
    ${StyledValueBox} {
      background-color: ${themeCssVariables.background.transparent.light};
    }

    ${StyledEditButton} {
      display: inline-flex;
    }
  }
`;

type AiChatApprovalEditableValueButtonProps = {
  ref?: Ref<HTMLButtonElement>;
  ariaLabel: string;
  EditIcon?: IconComponent;
  onClick: () => void;
  children: ReactNode;
};

export const AiChatApprovalEditableValueButton = ({
  ref,
  ariaLabel,
  EditIcon,
  onClick,
  children,
}: AiChatApprovalEditableValueButtonProps) => (
  <StyledButton
    ref={ref}
    type="button"
    aria-label={ariaLabel}
    onClick={onClick}
  >
    <StyledValueBox>
      <StyledValueContent>{children}</StyledValueContent>
    </StyledValueBox>
    {isDefined(EditIcon) && (
      <StyledEditButton aria-hidden="true">
        <IconButton
          render={<span />}
          nativeButton={false}
          elevated
          size="sm"
          tabIndex={-1}
          aria-label=""
        >
          <EditIcon />
        </IconButton>
      </StyledEditButton>
    )}
  </StyledButton>
);
