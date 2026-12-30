import { Status } from 'twenty-ui/primitives/data-display';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';

import { useCoreAgentRunWaitingLabel } from '@/object-core/agents/hooks/useCoreAgentRunWaitingLabel';
import { type CoreAgentRun } from '@/object-core/agents/types/CoreAgentRun';
import { getCoreAgentRunStatusLabelAndColor } from '@/object-core/agents/utils/getCoreAgentRunStatusLabelAndColor';
import { AgentTurnStatus } from '~/generated-metadata/graphql';

type CoreAgentRunStatusProps = {
  run: Pick<
    CoreAgentRun,
    'status' | 'waitingForWorkspaceMemberId' | 'waitingForInboxChannelId'
  >;
};

export const CoreAgentRunStatus = ({ run }: CoreAgentRunStatusProps) => {
  const { label, color } = getCoreAgentRunStatusLabelAndColor(run.status);
  const waitingLabel = useCoreAgentRunWaitingLabel(run);

  return (
    <Status color={color} loading={run.status === AgentTurnStatus.RUNNING}>
      <OverflowingTextWithTooltip text={waitingLabel ?? label} />
    </Status>
  );
};
