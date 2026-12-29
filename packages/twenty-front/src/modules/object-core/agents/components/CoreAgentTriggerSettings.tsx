import { isDefined } from 'twenty-shared/utils';

import { CoreAgentTriggerEditor } from '@/object-core/agents/components/CoreAgentTriggerEditor';
import { useIsCoreAgentReadOnly } from '@/object-core/agents/hooks/useIsCoreAgentReadOnly';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';

type CoreAgentTriggerSettingsProps = {
  agent: CoreAgent;
  triggerId: string;
};

export const CoreAgentTriggerSettings = ({
  agent,
  triggerId,
}: CoreAgentTriggerSettingsProps) => {
  const isReadOnly = useIsCoreAgentReadOnly(agent);
  const { triggers } = useTriggersOfTarget({ agentId: agent.id });

  const trigger = triggers.find(({ id }) => id === triggerId);

  if (!isDefined(trigger)) {
    return null;
  }

  return (
    <CoreAgentTriggerEditor
      key={trigger.id}
      trigger={trigger}
      isReadOnly={isReadOnly}
    />
  );
};
