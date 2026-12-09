import { describe, expect, it } from 'vitest';

import enrichIpFunction from 'src/logic-functions/enrich-ip.function';

const getWorkflowMinConfidenceOptions = () => {
  const [inputSchema] =
    enrichIpFunction.config.workflowActionTriggerSettings?.inputSchema ?? [];

  return inputSchema?.properties?.minConfidence?.enum;
};

describe('enrich-ip workflow action', () => {
  it('defaults the minimum confidence to low', () => {
    expect(getWorkflowMinConfidenceOptions()?.[0]).toBe('low');
  });

  it('keeps every confidence level selectable', () => {
    expect(getWorkflowMinConfidenceOptions()).toEqual(
      expect.arrayContaining([
        'very low',
        'low',
        'moderate',
        'high',
        'very high',
      ]),
    );
    expect(getWorkflowMinConfidenceOptions()).toHaveLength(5);
  });
});
