import { isPremiumAiModel } from 'src/engine/metadata-modules/ai/ai-models/utils/is-premium-ai-model.util';

describe('isPremiumAiModel', () => {
  it.each([
    [0, false],
    [2, false],
    [3, true],
    [8, true],
  ])(
    'rates a model at $%s per million input tokens as premium: %s',
    (inputCostPerMillionTokens, expected) => {
      expect(isPremiumAiModel({ inputCostPerMillionTokens })).toBe(expected);
    },
  );
});
