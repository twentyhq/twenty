import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconArrowRight } from 'twenty-ui/icon';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledPreviousValue = styled.del`
  color: ${themeCssVariables.font.color.tertiary};
  min-width: 0;
  overflow: hidden;
`;

const StyledChangeIcon = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  display: inline-flex;
  flex-shrink: 0;
`;

type AiChatApprovalChangedValueProps = {
  previousValue?: ReactNode;
  value: ReactNode;
};

export const AiChatApprovalChangedValue = ({
  previousValue,
  value,
}: AiChatApprovalChangedValueProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  return (
    <>
      {isDefined(previousValue) && (
        <>
          <VisuallyHidden>{t`Previous value:`}</VisuallyHidden>
          <StyledPreviousValue>{previousValue}</StyledPreviousValue>
          <StyledChangeIcon aria-hidden="true">
            <IconArrowRight size={theme.icon.size.sm} />
          </StyledChangeIcon>
          <VisuallyHidden>{t`Proposed value:`}</VisuallyHidden>
        </>
      )}
      {value}
    </>
  );
};
