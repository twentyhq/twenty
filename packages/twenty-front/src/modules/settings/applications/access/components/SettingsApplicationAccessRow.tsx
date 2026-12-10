import { APPLICATION_ACCESS_COLUMNS } from '@/settings/applications/access/constants/ApplicationAccessColumns';
import { APPLICATION_ACCESS_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/applications/access/constants/ApplicationAccessTableGridTemplateColumns';
import { type ApplicationAccessColumn } from '@/settings/applications/access/types/ApplicationAccessColumn';
import { type ApplicationAccessValues } from '@/settings/applications/access/types/ApplicationAccessValues';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconTrash } from 'twenty-ui/icon';
import { Checkbox } from 'twenty-ui/primitives/input';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledNameCell = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

const StyledOrigin = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  flex-shrink: 0;
`;

type SettingsApplicationAccessRowProps = {
  icon: ReactNode;
  label: string;
  granted: ApplicationAccessValues;
  requested: ApplicationAccessValues;
  isEditable: boolean;
  onToggle: (column: ApplicationAccessColumn) => void;
  onRemove?: () => void;
};

export const SettingsApplicationAccessRow = ({
  icon,
  label,
  granted,
  requested,
  isEditable,
  onToggle,
  onRemove,
}: SettingsApplicationAccessRowProps) => {
  const { t } = useLingui();

  const isRequested = APPLICATION_ACCESS_COLUMNS.some(
    (column) => requested[column],
  );
  const isAddedByAdmin = APPLICATION_ACCESS_COLUMNS.some(
    (column) => granted[column] && !requested[column],
  );

  const isPending = APPLICATION_ACCESS_COLUMNS.some(
    (column) => requested[column] && !granted[column],
  );

  const origin = isPending
    ? t`Pending approval`
    : isRequested
      ? isAddedByAdmin
        ? t`Requested · extended`
        : t`Requested`
      : isAddedByAdmin
        ? t`Added`
        : undefined;

  return (
    <TableRow
      gridTemplateColumns={APPLICATION_ACCESS_TABLE_GRID_TEMPLATE_COLUMNS}
    >
      <TableCell color={themeCssVariables.font.color.primary}>
        <StyledNameCell>
          {icon}
          <OverflowingTextWithTooltip text={label} />
          {origin !== undefined && <StyledOrigin>· {origin}</StyledOrigin>}
        </StyledNameCell>
      </TableCell>
      {APPLICATION_ACCESS_COLUMNS.map((column) => {
        const isLocked = requested[column];
        const checkbox = (
          <Checkbox
            checked={granted[column]}
            disabled={isLocked || !isEditable}
            onCheckedChange={() => onToggle(column)}
          />
        );

        return (
          <TableCell key={column} align="center">
            {isLocked ? (
              <Tooltip
                content={
                  granted[column]
                    ? t`The app asks for this, so it stays on`
                    : t`Waiting for an admin to approve`
                }
                delay={TooltipDelay.shortDelay}
              >
                <span>{checkbox}</span>
              </Tooltip>
            ) : (
              checkbox
            )}
          </TableCell>
        );
      })}
      <TableCell align="right">
        {isEditable && onRemove !== undefined && !isRequested && (
          <LightIconButton
            emphasis="subtle"
            aria-label={t`Remove ${label}`}
            onClick={onRemove}
          >
            <IconTrash />
          </LightIconButton>
        )}
      </TableCell>
    </TableRow>
  );
};
