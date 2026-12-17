import { describe, expect, it } from 'vitest';

import { executeDeployedFunctionOrThrow } from './execute-deployed-function-or-throw';

describe('Instagram app deployed functions', () => {
  it('uninstalls cleanly when no Instagram account is connected', async () => {
    const execution = await executeDeployedFunctionOrThrow({
      functionName: 'instagram-uninstall',
    });

    expect(execution.status).toBe('SUCCESS');
    expect(execution.data).toEqual({
      removedConnectionCount: 0,
    });
  });
});
