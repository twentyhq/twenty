import { useQuery } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  IconBolt,
  IconCalendarTime,
  IconCoins,
  IconPlayerPlay,
  IconStatusChange,
  IconSum,
  IconTextSize,
  IconTimeDuration30,
} from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { useOpenAskAiThread } from '@/ai-chat/threads/hooks/useOpenAskAiThread';
import { CoreAgentRunConversation } from '@/object-core/agents/components/CoreAgentRunConversation';
import { CoreAgentRunRow } from '@/object-core/agents/components/CoreAgentRunRow';
import { useCanTestCoreAgent } from '@/object-core/agents/hooks/useCanTestCoreAgent';
import { useOpenCoreAgentTestSidePanel } from '@/object-core/agents/hooks/useOpenCoreAgentTestSidePanel';
import { CoreObjectRunsEmptyState } from '@/object-core/components/CoreObjectRunsEmptyState';
import { CoreObjectTableHeaderRow } from '@/object-core/components/CoreObjectTableHeaderRow';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { CORE_AGENT_RUNS_GRID_TEMPLATE_COLUMNS } from '@/object-core/agents/constants/CoreAgentRunsGridTemplateColumns';
import { type CoreAgentRun } from '@/object-core/agents/types/CoreAgentRun';
import { groupCoreAgentRunsByConversation } from '@/object-core/agents/utils/groupCoreAgentRunsByConversation';
import { EmptyState } from '@/ui/feedback/empty-state/components/EmptyState';
import { TableSkeletonRows } from '@/ui/layout/table/components/TableSkeletonRows';
import { Table } from '@/ui/layout/table/components/Table';
import { CORE_AGENT_RUNS_POLL_INTERVAL_IN_MS } from '@/object-core/agents/constants/CoreAgentRunsPollIntervalInMs';
import { GetAgentRunsDocument } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

const StyledTurnsContainer = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
`;

const StyledEmptyStateContainer = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
`;

const toggleId = (ids: Set<string>, id: string): Set<string> => {
  const nextIds = new Set(ids);

  if (nextIds.has(id)) {
    nextIds.delete(id);
  } else {
    nextIds.add(id);
  }

  return nextIds;
};

type CoreAgentRunsContentProps = {
  agent: CoreAgent;
};

export const CoreAgentRunsContent = ({ agent }: CoreAgentRunsContentProps) => {
  const { t } = useLingui();
  const [expandedRunIds, setExpandedRunIds] = useState<Set<string>>(new Set());
  const { openAskAiThread } = useOpenAskAiThread();
  const canTest = useCanTestCoreAgent(agent);
  const { openCoreAgentTestSidePanel } = useOpenCoreAgentTestSidePanel();

  // runs start and settle outside this page, so the list refreshes while it is visible
  const { data, loading, error } = useQuery(GetAgentRunsDocument, {
    variables: { agentId: agent.id },
    pollInterval: CORE_AGENT_RUNS_POLL_INTERVAL_IN_MS,
    skipPollAttempt: () => document.hidden,
  });

  const runs = data?.agentRuns ?? [];

  const header = (
    <CoreObjectTableHeaderRow
      gridTemplateColumns={CORE_AGENT_RUNS_GRID_TEMPLATE_COLUMNS}
      columns={[
        { label: t`Status`, Icon: IconStatusChange },
        { label: t`Started`, Icon: IconCalendarTime },
        { label: t`Source`, Icon: IconBolt },
        { label: t`Input`, Icon: IconTextSize },
        { label: t`Tokens`, Icon: IconSum, align: 'right' },
        { label: t`Credits`, Icon: IconCoins, align: 'right' },
        { label: t`Duration`, Icon: IconTimeDuration30, align: 'right' },
      ]}
    />
  );

  if (loading && runs.length === 0) {
    return (
      <Table>
        {header}
        <TableSkeletonRows
          gridTemplateColumns={CORE_AGENT_RUNS_GRID_TEMPLATE_COLUMNS}
          columnCount={7}
        />
      </Table>
    );
  }

  if (isDefined(error) && runs.length === 0) {
    return (
      <StyledEmptyStateContainer>
        <CoreObjectRunsEmptyState
          placeholderType="errorIndex"
          title={t`Could not load turns`}
          description={t`Try again in a moment`}
        />
      </StyledEmptyStateContainer>
    );
  }

  if (runs.length === 0) {
    return (
      <StyledEmptyStateContainer>
        <CoreObjectRunsEmptyState
          placeholderType="emptyTimeline"
          title={t`No turns yet`}
          description={t`Turns appear here once you test this agent, or a workflow or an app uses it`}
          action={
            canTest && (
              <EmptyState.Actions>
                <Button
                  startIcon={<IconPlayerPlay />}
                  onClick={() => openCoreAgentTestSidePanel(agent.id)}
                  variant="outline"
                >{t`Test agent`}</Button>
              </EmptyState.Actions>
            )
          }
        />
      </StyledEmptyStateContainer>
    );
  }

  const handleRunClick = (
    run: Pick<CoreAgentRun, 'id' | 'threadId' | 'canReadThread'>,
  ) => {
    if (isDefined(run.threadId) && run.canReadThread) {
      openAskAiThread(run.threadId);
      return;
    }

    setExpandedRunIds((runIds) => toggleId(runIds, run.id));
  };

  return (
    <StyledTurnsContainer>
      <Table>
        {header}
        {groupCoreAgentRunsByConversation(runs).map((item) =>
          item.type === 'conversation' ? (
            <CoreAgentRunConversation
              key={item.threadId}
              threadId={item.threadId}
              title={item.title}
              runs={item.runs}
            />
          ) : (
            <CoreAgentRunRow
              key={item.run.id}
              run={item.run}
              isExpanded={expandedRunIds.has(item.run.id)}
              onClick={() => handleRunClick(item.run)}
            />
          ),
        )}
      </Table>
    </StyledTurnsContainer>
  );
};
