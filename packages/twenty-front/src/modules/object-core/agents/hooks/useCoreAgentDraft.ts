import { coreAgentDraftFamilyState } from '@/object-core/agents/states/coreAgentDraftFamilyState';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { type CoreAgentFormValues } from '@/object-core/agents/validation-schemas/coreAgentFormSchema';
import { getCoreAgentInitialFormValues } from '@/object-core/agents/utils/getCoreAgentInitialFormValues';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const useCoreAgentDraft = (agent: CoreAgent) => {
  const coreAgentDraft = useAtomFamilyStateValue(
    coreAgentDraftFamilyState,
    agent.id,
  );
  const setCoreAgentDraft = useSetAtomFamilyState(
    coreAgentDraftFamilyState,
    agent.id,
  );

  const updateDraft = (
    getNextDraft: (draft: CoreAgentFormValues) => CoreAgentFormValues,
  ) =>
    setCoreAgentDraft((currentDraft) =>
      getNextDraft(currentDraft ?? getCoreAgentInitialFormValues(agent)),
    );

  return {
    draft: coreAgentDraft ?? getCoreAgentInitialFormValues(agent),
    updateDraft,
    resetDraft: () => setCoreAgentDraft(undefined),
    resetDraftIfUnchanged: (savedDraft: CoreAgentFormValues) =>
      setCoreAgentDraft((currentDraft) =>
        isDeeplyEqual(currentDraft, savedDraft) ? undefined : currentDraft,
      ),
  };
};
