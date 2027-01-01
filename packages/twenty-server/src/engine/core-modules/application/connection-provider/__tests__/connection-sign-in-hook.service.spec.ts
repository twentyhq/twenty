import { Logger } from '@nestjs/common';

import { ConnectionSignInHookService } from 'src/engine/core-modules/application/connection-provider/connection-sign-in-hook.service';

const signIn = {
  connectionProviderId: 'connection-provider-id',
  workspaceId: 'workspace-id',
  userWorkspaceId: 'user-workspace-id',
};

describe('ConnectionSignInHookService', () => {
  let service: ConnectionSignInHookService;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    service = new ConnectionSignInHookService();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('waits for the hooks and passes them the sign-in', async () => {
    const hook = jest.fn().mockResolvedValue(undefined);

    service.register('test', hook);
    await service.runHooks(signIn);

    expect(hook).toHaveBeenCalledWith(signIn);
  });

  it('resolves when a hook fails', async () => {
    service.register('test', () => Promise.reject(new Error('Unreachable')));

    await expect(service.runHooks(signIn)).resolves.toBeUndefined();
  });

  it('stops waiting for a hook after 5 seconds', async () => {
    const onSettled = jest.fn();

    service.register('test', () => new Promise(() => undefined));
    const run = service.runHooks(signIn).then(onSettled);

    await jest.advanceTimersByTimeAsync(4_999);
    expect(onSettled).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(1);
    await run;
    expect(onSettled).toHaveBeenCalled();
  });
});
