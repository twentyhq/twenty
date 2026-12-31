import { IconPlayerPlay } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { useOpenCoreAgentTestSidePanel } from '@/object-core/agents/hooks/useOpenCoreAgentTestSidePanel';
import { CORE_AGENT_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentTestCommandId';

type CoreAgentTestCommandProps = {
  agentId: string;
  label: string;
};

export const CoreAgentTestCommand = ({
  agentId,
  label,
}: CoreAgentTestCommandProps) => {
  const { openCoreAgentTestSidePanel } = useOpenCoreAgentTestSidePanel();

  const handleTest = () => openCoreAgentTestSidePanel(agentId);

  return (
    <CoreObjectCommand
      id={CORE_AGENT_TEST_COMMAND_ID}
      label={label}
      Icon={IconPlayerPlay}
      onClick={handleTest}
    />
  );
};
