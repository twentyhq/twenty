import {
  type AiDataPolicy,
  isAiModelCompliantWithDataPolicy,
  JEV_MODEL_ID,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type JevAvailability } from '@/ai/types/JevAvailability';
import { type ClientAiEvaluationModelConfig } from '~/generated-metadata/graphql';

export const getJevAvailability = ({
  aiEvaluationModels,
  aiDataPolicy,
}: {
  aiEvaluationModels: Pick<
    ClientAiEvaluationModelConfig,
    'modelId' | 'isAvailable' | 'dataResidency' | 'zeroDataRetention'
  >[];
  aiDataPolicy: AiDataPolicy;
}): JevAvailability => {
  const jevModel = aiEvaluationModels.find(
    (model) => model.modelId === JEV_MODEL_ID && model.isAvailable,
  );

  if (!isDefined(jevModel)) {
    return 'notConfigured';
  }

  return isAiModelCompliantWithDataPolicy({ model: jevModel, aiDataPolicy })
    ? 'available'
    : 'excludedByDataPolicy';
};
