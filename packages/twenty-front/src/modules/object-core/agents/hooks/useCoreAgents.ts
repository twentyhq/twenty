import { useQuery } from '@apollo/client/react';
import { useCallback, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { CORE_AGENT_RUNS_POLL_INTERVAL_IN_MS } from '@/object-core/agents/constants/CoreAgentRunsPollIntervalInMs';
import { CORE_AGENT_TABLE_COLUMNS } from '@/object-core/agents/constants/CoreAgentTableColumns';
import { coreAgentsFilterSettingsState } from '@/object-core/agents/states/coreAgentsFilterSettingsState';
import { useCanReadCoreAgentRuns } from '@/object-core/agents/hooks/useCanReadCoreAgentRuns';
import { buildCoreAgentTableRows } from '@/object-core/agents/utils/buildCoreAgentTableRows';
import { isCoreAgentMatchingFilterSettings } from '@/object-core/agents/utils/isCoreAgentMatchingFilterSettings';
import { useSortedCoreObjects } from '@/object-core/hooks/useSortedCoreObjects';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  FindManyAgentsDocument,
  GetAgentRunSummariesDocument,
} from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

export const CORE_AGENTS_TABLE_ID = 'coreAgents';

export const useCoreAgents = ({
  tableId = CORE_AGENTS_TABLE_ID,
}: {
  tableId?: string;
} = {}) => {
  const coreAgentsFilterSettings = useAtomStateValue(
    coreAgentsFilterSettingsState,
  );

  // Workflow steps and the agent page create and delete agents without touching this query's cache
  const { data, loading, error, refetch } = useQuery(FindManyAgentsDocument, {
    fetchPolicy: 'cache-and-network',
  });

  const canReadCoreAgentRuns = useCanReadCoreAgentRuns();

  // Runs start and settle outside this page, so the summaries refresh while it is visible
  const { data: runSummariesData } = useQuery(GetAgentRunSummariesDocument, {
    fetchPolicy: 'cache-and-network',
    skip: !canReadCoreAgentRuns,
    pollInterval: CORE_AGENT_RUNS_POLL_INTERVAL_IN_MS,
    skipPollAttempt: () => document.hidden,
  });

  const refetchCoreAgents = useCallback(() => {
    void refetch().catch(logError);
  }, [refetch]);

  const listedAgents = useMemo(
    () =>
      buildCoreAgentTableRows({
        coreAgents: (data?.findManyAgents ?? []).filter((agent) =>
          isCoreAgentMatchingFilterSettings({
            agent,
            filterSettings: coreAgentsFilterSettings,
          }),
        ),
        runSummaries: runSummariesData?.agentRunSummaries ?? null,
      }),
    [
      data?.findManyAgents,
      runSummariesData?.agentRunSummaries,
      coreAgentsFilterSettings,
    ],
  );

  const coreAgents = useSortedCoreObjects({
    tableId,
    columns: CORE_AGENT_TABLE_COLUMNS,
    items: listedAgents,
  });

  return {
    coreAgents,
    refetchCoreAgents,
    isInitialLoading: loading && !isDefined(data),
    error,
  };
};
