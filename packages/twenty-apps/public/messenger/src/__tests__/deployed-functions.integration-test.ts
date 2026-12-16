import { describe, expect, it } from 'vitest';

import { executeDeployedFunctionOrThrow } from './execute-deployed-function-or-throw';

describe('Messenger app deployed functions', () => {
  it('uninstalls cleanly when no Messenger account is connected', async () => {
    const execution = await executeDeployedFunctionOrThrow({
      functionName: 'messenger-uninstall',
    });

    expect(execution.status).toBe('SUCCESS');
    expect(execution.data).toEqual({
      removedConnectionCount: 0,
    });
  });
});
