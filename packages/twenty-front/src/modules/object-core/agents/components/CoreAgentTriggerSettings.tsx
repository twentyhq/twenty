import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { useRegisterAiChatFormContext } from '@/ai-chat/hooks/useRegisterAiChatFormContext';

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

  const { handleFieldFocus } = useRegisterAiChatFormContext({
    formId: `core-agent-trigger-${agent.id}-${triggerId}`,
    label: t`Agent trigger`,
    readFields: () => {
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

      return [
        {
          name: 'condition',
          label: t`Condition`,
          value: condition,
          isChanged:
            condition !==
            (getCoreAgentTriggerCondition({
              triggers: agent.triggers,
              triggerId,
            }) ?? ''),
        },
      ];
    },
  });

  const trigger = parseCoreAgentTriggers(draft.triggers).find(
    ({ id }) => id === triggerId,
  );

  if (!isDefined(trigger)) {
    return null;
  }

  return (
    <CoreAgentTriggerForm
      key={`${trigger.id}-${coreAgentDiscardCount}`}
      trigger={trigger}
      isReadOnly={isReadOnly}
      onConditionFocus={() => handleFieldFocus('condition')}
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
  );
};
