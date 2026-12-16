import { styled } from '@linaria/react';
import { IconInfoCircle } from 'twenty-ui/icon';
import { Card, Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { type ApplicationMonitoringKpi } from '@/settings/application-monitoring/types/ApplicationMonitoringKpi';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

const StyledKpis = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
`;

const StyledKpi = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledKpiLabel = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
  justify-content: space-between;
`;

const StyledInfoIcon = styled(IconInfoCircle)`
  color: ${themeCssVariables.font.color.tertiary};
  cursor: default;
  flex-shrink: 0;
`;

const StyledKpiValue = styled.div<{ isAlert: boolean }>`
  color: ${({ isAlert }) =>
    isAlert
      ? themeCssVariables.color.red
      : themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.xl};
  font-variant-numeric: tabular-nums;
  font-weight: ${themeCssVariables.font.weight.semiBold};
`;

type ApplicationMonitoringKpiCardsProps = {
  kpis: ApplicationMonitoringKpi[];
};

export const ApplicationMonitoringKpiCards = ({
  kpis,
}: ApplicationMonitoringKpiCardsProps) => {
  const theme = useTheme();

  return (
    <StyledKpis>
      {kpis.map(({ label, value, description, isAlert }) => (
        <Card.Root
          key={label}
          backgroundColor={themeCssVariables.background.secondary}
        >
          <StyledKpi>
            <StyledKpiLabel>
              {label}
              <Tooltip
                content={description}
                arrow
                side="top"
                delay={TooltipDelay.shortDelay}
                positionMethod="fixed"
              >
                <StyledInfoIcon
                  aria-label={description}
                  size={theme.icon.size.sm}
                />
              </Tooltip>
            </StyledKpiLabel>
            <StyledKpiValue isAlert={isAlert}>{value}</StyledKpiValue>
          </StyledKpi>
        </Card.Root>
      ))}
    </StyledKpis>
  );
};
