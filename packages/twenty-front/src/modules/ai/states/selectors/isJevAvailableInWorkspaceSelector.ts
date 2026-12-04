import {
  isAiModelCompliantWithDataPolicy,
  JEV_MODEL_ID,
} from 'twenty-shared/ai';

import { getWorkspaceAiDataPolicy } from '@/ai/utils/getWorkspaceAiDataPolicy';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { aiEvaluationModelsState } from '@/client-config/states/aiEvaluationModelsState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const isJevAvailableInWorkspaceSelector = createAtomSelector<boolean>({
  key: 'isJevAvailableInWorkspaceSelector',
  get: ({ get }) => {
    const aiDataPolicy = getWorkspaceAiDataPolicy(get(currentWorkspaceState));

    return get(aiEvaluationModelsState).some(
      (model) =>
        model.modelId === JEV_MODEL_ID &&
        model.isAvailable &&
        isAiModelCompliantWithDataPolicy({ model, aiDataPolicy }),
    );
  },
});
