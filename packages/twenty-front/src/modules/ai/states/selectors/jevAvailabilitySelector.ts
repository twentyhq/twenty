import {
  isAiModelCompliantWithDataPolicy,
  JEV_MODEL_ID,
} from 'twenty-shared/ai';

import { getWorkspaceAiDataPolicy } from '@/ai/utils/getWorkspaceAiDataPolicy';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { aiEvaluationModelsState } from '@/client-config/states/aiEvaluationModelsState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const jevAvailabilitySelector = createAtomSelector<
  'AVAILABLE' | 'NOT_CONFIGURED' | 'NOT_ALLOWED_BY_DATA_POLICY'
>({
  key: 'jevAvailabilitySelector',
  get: ({ get }) => {
    const jevModel = get(aiEvaluationModelsState).find(
      (model) => model.modelId === JEV_MODEL_ID,
    );

    if (jevModel?.isAvailable !== true) {
      return 'NOT_CONFIGURED';
    }

    const aiDataPolicy = getWorkspaceAiDataPolicy(get(currentWorkspaceState));

    return isAiModelCompliantWithDataPolicy({ model: jevModel, aiDataPolicy })
      ? 'AVAILABLE'
      : 'NOT_ALLOWED_BY_DATA_POLICY';
  },
});
