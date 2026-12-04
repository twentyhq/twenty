import { type JevAvailability } from '@/ai/types/JevAvailability';
import { getJevAvailability } from '@/ai/utils/getJevAvailability';
import { getWorkspaceAiDataPolicy } from '@/ai/utils/getWorkspaceAiDataPolicy';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { aiEvaluationModelsState } from '@/client-config/states/aiEvaluationModelsState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const workspaceJevAvailabilitySelector =
  createAtomSelector<JevAvailability>({
    key: 'workspaceJevAvailabilitySelector',
    get: ({ get }) =>
      getJevAvailability({
        aiEvaluationModels: get(aiEvaluationModelsState),
        aiDataPolicy: getWorkspaceAiDataPolicy(get(currentWorkspaceState)),
      }),
  });
