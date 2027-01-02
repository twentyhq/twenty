import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import {
  IconCalendarTime,
  IconStatusChange,
  IconTextSize,
  IconTimeDuration30,
  IconVersions,
} from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import {
  CoreObjectTableBody,
  CoreObjectTableRow,
} from '@/object-core/components/CoreObjectTableRow';
import { CoreObjectTableFetchMoreTrigger } from '@/object-core/components/CoreObjectTableFetchMoreTrigger';
import { CORE_WORKFLOW_RUNS_GRID_TEMPLATE_COLUMNS } from '@/object-core/workflows/constants/CoreWorkflowRunsGridTemplateColumns';
import { useCoreWorkflowRuns } from '@/object-core/workflows/hooks/useCoreWorkflowRuns';
import { CoreObjectRunsEmptyState } from '@/object-core/components/CoreObjectRunsEmptyState';
import { CoreObjectTableHeaderRow } from '@/object-core/components/CoreObjectTableHeaderRow';
import { useOpenCoreWorkflowRun } from '@/object-core/workflows/hooks/useOpenCoreWorkflowRun';
import { handleCoreObjectTableRowKeyDown } from '@/object-core/utils/handleCoreObjectTableRowKeyDown';
import { TableSkeletonRows } from '@/ui/layout/table/components/TableSkeletonRows';
import { DateTimeDisplay } from '@/ui/field/display/components/DateTimeDisplay';
import { Table } from '@/ui/layout/table/components/Table';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { getWorkflowRunStatusTagProps } from '@/workflow/workflow-diagram/utils/getWorkflowRunStatusTagProps';
import { Tag } from 'twenty-ui/primitives/data-display';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { formatDuration } from '~/utils/format/formatDuration';

type CoreWorkflowRunsTabProps = {
  coreWorkflowId: string;
  versionLabelById: Map<string, string>;
};

export const CoreWorkflowRunsTab = ({
  coreWorkflowId,
  versionLabelById,
}: CoreWorkflowRunsTabProps) => {
  const { t } = useLingui();
  const { openCoreWorkflowRun } = useOpenCoreWorkflowRun();
  const { runs, loading, error, hasNextPage, fetchMoreRuns } =
    useCoreWorkflowRuns(coreWorkflowId);

  const header = (
    <CoreObjectTableHeaderRow
      gridTemplateColumns={CORE_WORKFLOW_RUNS_GRID_TEMPLATE_COLUMNS}
      columns={[
        { label: t`Name`, Icon: IconTextSize },
        { label: t`Status`, Icon: IconStatusChange },
        { label: t`Started`, Icon: IconCalendarTime },
        { label: t`Duration`, Icon: IconTimeDuration30, align: 'right' },
        { label: t`Version`, Icon: IconVersions },
      ]}
    />
  );

  if (loading && runs.length === 0) {
    return (
      <Table>
        {header}
        <TableSkeletonRows
          gridTemplateColumns={CORE_WORKFLOW_RUNS_GRID_TEMPLATE_COLUMNS}
          columnCount={5}
        />
      </Table>
    );
  }

  if (isDefined(error) && runs.length === 0) {
    return (
      <CoreObjectRunsEmptyState
        placeholderType="errorIndex"
        title={t`Could not load runs`}
        description={t`Try again in a moment`}
      />
    );
  }

  if (runs.length === 0) {
    return (
      <CoreObjectRunsEmptyState
        placeholderType="emptyTimeline"
        title={t`No runs yet`}
        description={t`Runs appear here once this workflow is triggered`}
      />
    );
  }

  return (
    <>
      <Table>
        {header}
        <CoreObjectTableBody>
          {runs.map((run) => {
            const { color, text } = getWorkflowRunStatusTagProps({
              workflowRunStatus: run.status,
            });
            const openRun = () => openCoreWorkflowRun(run.id);
            const durationInMs =
              isDefined(run.startedAt) && isDefined(run.endedAt)
                ? new Date(run.endedAt).getTime() -
                  new Date(run.startedAt).getTime()
                : null;

            return (
              <CoreObjectTableRow
                key={run.id}
                gridTemplateColumns={CORE_WORKFLOW_RUNS_GRID_TEMPLATE_COLUMNS}
                onClick={openRun}
                onKeyDown={handleCoreObjectTableRowKeyDown(openRun)}
                role="button"
                tabIndex={0}
              >
                <TableCell overflow="hidden">
                  <OverflowingTextWithTooltip text={run.name} />
                </TableCell>
                <TableCell>
                  <Tag color={color}>{text}</Tag>
                </TableCell>
                <TableCell color={themeCssVariables.font.color.secondary}>
                  <DateTimeDisplay value={run.startedAt ?? run.createdAt} />
                </TableCell>
                <TableCell
                  align="right"
                  color={themeCssVariables.font.color.secondary}
                >
                  {isDefined(durationInMs) ? formatDuration(durationInMs) : ''}
                </TableCell>
                <TableCell color={themeCssVariables.font.color.secondary}>
                  {isDefined(run.coreWorkflowVersionId)
                    ? versionLabelById.get(run.coreWorkflowVersionId)
                    : ''}
                </TableCell>
              </CoreObjectTableRow>
            );
          })}
        </CoreObjectTableBody>
      </Table>
      {hasNextPage && (
        <CoreObjectTableFetchMoreTrigger
          isFetchingNextPage={loading}
          onFetchNextPage={fetchMoreRuns}
        />
      )}
    </>
  );
};
