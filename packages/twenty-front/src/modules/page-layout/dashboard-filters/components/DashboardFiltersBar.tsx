import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { LightButton } from 'twenty-ui/components/input';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledBar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
`;

const StyledChips = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

type DashboardFiltersBarProps = {
  children: ReactNode;
  onReset?: () => void;
};

export const DashboardFiltersBar = ({
  children,
  onReset,
}: DashboardFiltersBarProps) => {
  const { t } = useLingui();

  return (
    <StyledBar aria-label={t`Dashboard filters`} role="group">
      <StyledChips>{children}</StyledChips>
      {isDefined(onReset) && (
        <LightButton emphasis="subtle" onClick={onReset}>
          {t`Reset`}
        </LightButton>
      )}
    </StyledBar>
  );
};
