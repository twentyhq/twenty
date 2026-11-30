import { describe, expect, it } from 'vitest';

import { getToolStepLabel } from '../getToolStepLabel';

describe('getToolStepLabel', () => {
  it.each([
    [{ toolName: 'learn_tools', input: {} }, true, 'Learned tools'],
    [{ toolName: 'load_skills', input: {} }, false, 'Loading skills'],
    [
      { toolName: 'find_records', input: { objectName: 'person' } },
      true,
      'Searched person records',
    ],
    [{ toolName: 'find_many_people', input: {} }, false, 'Searching people'],
    [
      {
        toolName: 'execute_tool',
        input: {
          toolName: 'create_records',
          arguments: { objectName: 'company' },
        },
      },
      true,
      'Created company records',
    ],
    [
      { toolName: 'find_connected_accounts', input: {} },
      true,
      'Ran find connected accounts',
    ],
  ])('%o, finished %s → %s', (call, isFinished, label) => {
    expect(getToolStepLabel({ ...call, isFinished })).toBe(label);
  });
});
