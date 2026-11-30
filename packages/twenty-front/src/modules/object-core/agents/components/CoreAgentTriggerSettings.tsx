import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { AiChatFormContextEffect } from '@/ai-chat/components/AiChatFormContextEffect';
import { CoreAgentTriggerForm } from '@/object-core/agents/components/CoreAgentTriggerForm';
import { useCoreAgentDraft } from '@/object-core/agents/hooks/useCoreAgentDraft';
import { useIsCoreAgentReadOnly } from '@/object-core/agents/hooks/useIsCoreAgentReadOnly';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { coreAgentDraftFamilyState } from '@/object-core/agents/states/coreAgentDraftFamilyState';
import { coreAgentDiscardCountFamilyState } from '@/object-core/agents/states/coreAgentDiscardCountFamilyState';
import { buildCoreAgentDraft } from '@/object-core/agents/utils/buildCoreAgentDraft';
import { getCoreAgentTriggerCondition } from '@/object-core/agents/utils/getCoreAgentTriggerCondition';
import { parseCoreAgentTriggers } from '@/object-core/agents/utils/parseCoreAgentTriggers';
import { replaceCoreAgentTrigger } from '@/object-core/agents/utils/replaceCoreAgentTrigger';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

type CoreAgentTriggerSettingsProps = {
  agent: CoreAgent;
  triggerId: string;
};

export const CoreAgentTriggerSettings = ({
  agent,
  triggerId,
}: CoreAgentTriggerSettingsProps) => {
  const isReadOnly = useIsCoreAgentReadOnly(agent);
  const { draft, updateDraft } = useCoreAgentDraft(agent);
  const coreAgentDiscardCount = useAtomFamilyStateValue(
    coreAgentDiscardCountFamilyState,
    agent.id,
  );
  const { t } = useLingui();
  const store = useStore();

  const readTriggerFields = useCallback(() => {
    const currentDraft =
      store.get(coreAgentDraftFamilyState.atomFamily(agent.id)) ??
      buildCoreAgentDraft(agent);
    const condition = getCoreAgentTriggerCondition({
      triggers: currentDraft.triggers,
      triggerId,
    });

    if (!isDefined(condition)) {
      return [];
    }

    const savedCondition =
      getCoreAgentTriggerCondition({ triggers: agent.triggers, triggerId }) ??
      '';

    return [
      {
        name: 'condition',
        label: t`Condition`,
        value: condition,
        isChanged: condition !== savedCondition,
      },
    ];
  }, [store, agent, triggerId, t]);

  const trigger = parseCoreAgentTriggers(draft.triggers).find(
    ({ id }) => id === triggerId,
  );

  if (!isDefined(trigger)) {
    return null;
  }

  return (
    <>
      <AiChatFormContextEffect
        formId={`core-agent-trigger-${agent.id}-${triggerId}`}
        label={t`Agent trigger`}
        resource={{ type: 'agent', id: agent.id }}
        readFields={readTriggerFields}
      />
      <CoreAgentTriggerForm
        key={`${trigger.id}-${coreAgentDiscardCount}`}
        trigger={trigger}
        isReadOnly={isReadOnly}
        onTriggerChange={(nextTrigger) =>
          updateDraft((currentDraft) => ({
            ...currentDraft,
            triggers: replaceCoreAgentTrigger({
              triggers: currentDraft.triggers,
              nextTrigger,
            }),
          }))
        }
      />
    </>
  );
};
