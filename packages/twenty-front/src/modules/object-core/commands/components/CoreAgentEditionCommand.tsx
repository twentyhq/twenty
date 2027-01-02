import { type IconComponent } from 'twenty-ui/icon';

import { useSaveCoreAgent } from '@/object-core/agents/hooks/useSaveCoreAgent';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

type CoreAgentEditionCommandProps = {
  id: string;
  label: string;
  Icon: IconComponent;
  agent: CoreAgent;
  edition: 'save' | 'discard';
};

export const CoreAgentEditionCommand = ({
  id,
  label,
  Icon,
  agent,
  edition,
}: CoreAgentEditionCommandProps) => {
  const { saveCoreAgent, discardCoreAgentChanges } = useSaveCoreAgent(agent);
  const { closeSidePanelMenu } = useSidePanelMenu();

  const handleClick = () => {
    closeSidePanelMenu();

    if (edition === 'save') {
      void saveCoreAgent();
    } else {
      discardCoreAgentChanges();
    }
  };

  return (
    <CoreObjectCommand
      id={id}
      label={label}
      Icon={Icon}
      onClick={handleClick}
    />
  );
};
