import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  IconAlertTriangle,
  IconCalendarTime,
  IconTextSize,
} from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';

import {
  CoreObjectTableBody,
  CoreObjectTableRow,
} from '@/object-core/components/CoreObjectTableRow';
import { CORE_WORKFLOW_FAILED_RUNS_GRID_TEMPLATE_COLUMNS } from '@/object-core/workflows/constants/CoreWorkflowFailedRunsGridTemplateColumns';
import { CoreObjectTableHeaderRow } from '@/object-core/components/CoreObjectTableHeaderRow';
import { useOpenCoreWorkflowRun } from '@/object-core/workflows/hooks/useOpenCoreWorkflowRun';
import { handleCoreObjectTableRowKeyDown } from '@/object-core/utils/handleCoreObjectTableRowKeyDown';
import { FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { DateTimeDisplay } from '@/ui/field/display/components/DateTimeDisplay';
import { Table } from '@/ui/layout/table/components/Table';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { type CoreWorkflowRunInsights } from '@/object-core/workflows/types/CoreWorkflowRunInsights';

type FailedRun = CoreWorkflowRunInsights['recentFailedRuns'][number];

const StyledEmpty = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

type CoreWorkflowRecentFailedRunsProps = {
  failedRuns: FailedRun[];
};

export const CoreWorkflowRecentFailedRuns = ({
  failedRuns,
}: CoreWorkflowRecentFailedRunsProps) => {
  const { t } = useLingui();
  const { openCoreWorkflowRun } = useOpenCoreWorkflowRun();

  if (failedRuns.length === 0) {
    return <StyledEmpty>{t`No failed runs`}</StyledEmpty>;
  }

  return (
    <Table>
      <CoreObjectTableHeaderRow
        gridTemplateColumns={CORE_WORKFLOW_FAILED_RUNS_GRID_TEMPLATE_COLUMNS}
        columns={[
          { label: t`Name`, Icon: IconTextSize },
          { label: t`Started`, Icon: IconCalendarTime },
          { label: t`Error`, Icon: IconAlertTriangle },
        ]}
      />
      <CoreObjectTableBody>
        {failedRuns.map((failedRun) => {
          const openRun = () => openCoreWorkflowRun(failedRun.id);
          return (
            <CoreObjectTableRow
              key={failedRun.id}
              gridTemplateColumns={
                CORE_WORKFLOW_FAILED_RUNS_GRID_TEMPLATE_COLUMNS
              }
              onClick={openRun}
              onKeyDown={handleCoreObjectTableRowKeyDown(openRun)}
              role="button"
              tabIndex={0}
            >
              <TableCell overflow="hidden">
                <OverflowingTextWithTooltip text={failedRun.name} />
              </TableCell>
              <TableCell color={themeCssVariables.font.color.secondary}>
                <DateTimeDisplay
                  value={failedRun.createdAt}
                  dateFieldSettings={{
                    displayFormat: FieldDateDisplayFormat.RELATIVE,
                  }}
                />
              </TableCell>
              <TableCell
                overflow="hidden"
                color={themeCssVariables.font.color.secondary}
              >
                <OverflowingTextWithTooltip text={failedRun.errorMessage} />
              </TableCell>
            </CoreObjectTableRow>
          );
        })}
      </CoreObjectTableBody>
    </Table>
  );
};
