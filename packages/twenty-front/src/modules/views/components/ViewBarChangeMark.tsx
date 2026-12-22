import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-shrink: 0;
  position: relative;
`;

const StyledDot = styled.span`
  background: ${themeCssVariables.color.blue};
  border-radius: 50%;
  box-shadow: 0 0 0 2px ${themeCssVariables.background.primary};
  corner-shape: round;
  height: 6px;
  pointer-events: none;
  position: absolute;
  right: -3px;
  top: -3px;
  width: 6px;
`;

type ViewBarChangeMarkProps = {
  children: ReactNode;
  isChanged: boolean;
};

export const ViewBarChangeMark = ({
  children,
  isChanged,
}: ViewBarChangeMarkProps) => {
  const { t } = useLingui();

  return (
    <StyledContainer>
      {children}
      {isChanged && (
        <StyledDot role="img" aria-label={t`Changed from the view`} />
      )}
    </StyledContainer>
  );
};
