import { Injectable, Logger } from '@nestjs/common';

import { type ConnectionSignIn } from 'src/engine/core-modules/application/connection-provider/types/connection-sign-in.type';
import { withDeadline } from 'src/utils/with-deadline';

// The browser waits for the hooks before it returns to Twenty
const SIGN_IN_HOOK_TIMEOUT_MS = 5_000;

type ConnectionSignInHook = (signIn: ConnectionSignIn) => Promise<void>;

// Lets features react to a completed sign-in without the sign-in importing them
@Injectable()
export class ConnectionSignInHookService {
  private readonly logger = new Logger(ConnectionSignInHookService.name);
  private readonly hooks = new Map<string, ConnectionSignInHook>();

  register(name: string, hook: ConnectionSignInHook): void {
    this.hooks.set(name, hook);
  }

  // Never throws: the account is already connected, a failed hook must not report the sign-in as failed.
  async runHooks(signIn: ConnectionSignIn): Promise<void> {
    await Promise.all(
      [...this.hooks].map(([name, hook]) =>
        this.runHook({ name, hook, signIn }),
      ),
    );
  }

  // A hook past the deadline keeps running in the background
  private async runHook({
    name,
    hook,
    signIn,
  }: {
    name: string;
    hook: ConnectionSignInHook;
    signIn: ConnectionSignIn;
  }): Promise<void> {
    const description = `Sign-in hook ${name} of connection provider ${signIn.connectionProviderId} in workspace ${signIn.workspaceId}`;

    const completion = hook(signIn).catch((error: unknown) => {
      this.logger.error(
        `${description} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    });

    try {
      await withDeadline({
        promise: completion,
        timeoutMs: SIGN_IN_HOOK_TIMEOUT_MS,
        createTimeoutError: () =>
          new Error(`${description} is still running after the deadline`),
      });
    } catch (error) {
      this.logger.warn(error instanceof Error ? error.message : String(error));
    }
  }
}
