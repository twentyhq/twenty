import { JEV_MODEL_ID } from 'twenty-shared/ai';

import { getJevAvailability } from '@/ai/utils/getJevAvailability';

const NO_POLICY = {
  requiredDataResidencyRegion: null,
  isZeroDataRetentionRequired: false,
  isProductImprovementDataSharingEnabled: true,
};
const EU_POLICY = { ...NO_POLICY, requiredDataResidencyRegion: 'eu' as const };
const GLOBAL_JEV = {
  modelId: JEV_MODEL_ID,
  isAvailable: true,
  dataResidency: 'global',
};

describe('getJevAvailability', () => {
  it('is available without a data policy', () => {
    expect(
      getJevAvailability({
        aiEvaluationModels: [GLOBAL_JEV],
        aiDataPolicy: NO_POLICY,
      }),
    ).toBe('available');
  });

  it('is excluded when the workspace requires EU residency', () => {
    expect(
      getJevAvailability({
        aiEvaluationModels: [GLOBAL_JEV],
        aiDataPolicy: EU_POLICY,
      }),
    ).toBe('excludedByDataPolicy');
  });

  it('is available in an EU workspace once Jev runs in the EU', () => {
    expect(
      getJevAvailability({
        aiEvaluationModels: [{ ...GLOBAL_JEV, dataResidency: 'eu' }],
        aiDataPolicy: EU_POLICY,
      }),
    ).toBe('available');
  });

  it('is not configured when the instance has no TypeSafe key', () => {
    expect(
      getJevAvailability({
        aiEvaluationModels: [{ ...GLOBAL_JEV, isAvailable: false }],
        aiDataPolicy: EU_POLICY,
      }),
    ).toBe('notConfigured');
  });

  it('is not configured when Jev is not offered on the instance', () => {
    expect(
      getJevAvailability({ aiEvaluationModels: [], aiDataPolicy: NO_POLICY }),
    ).toBe('notConfigured');
  });
});
