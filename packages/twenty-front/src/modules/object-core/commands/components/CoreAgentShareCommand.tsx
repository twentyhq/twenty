import { IconShare } from 'twenty-ui/icon';

import { useOpenShareAgentSidePanel } from '@/object-core/agents/hooks/useOpenShareAgentSidePanel';
import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { CORE_AGENT_SHARE_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentShareCommandId';

type CoreAgentShareCommandProps = {
  agentId: string;
  label: string;
};

export const CoreAgentShareCommand = ({
  agentId,
  label,
}: CoreAgentShareCommandProps) => {
  const { openShareAgentSidePanel } = useOpenShareAgentSidePanel();

  const handleShare = () => openShareAgentSidePanel(agentId);

  return (
    <CoreObjectCommand
      id={CORE_AGENT_SHARE_COMMAND_ID}
      label={label}
      Icon={IconShare}
      onClick={handleShare}
    />
  );
};
