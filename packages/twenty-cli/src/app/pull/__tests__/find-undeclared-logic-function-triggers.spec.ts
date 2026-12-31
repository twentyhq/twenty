import { type LogicFunctionManifest } from 'twenty-shared/application';
import { FileFolder } from 'twenty-shared/types';
import { describe, expect, it } from 'vitest';

import { findUndeclaredLogicFunctionTriggers } from '@/app/pull/find-undeclared-logic-function-triggers';

const DECLARED_TRIGGER = '6f0c8a52-3b1d-4e7a-9c25-8d4e1f7a2b36';
const WORKSPACE_TRIGGER = '7f0c8a52-3b1d-4e7a-9c25-8d4e1f7a2b36';

const LOGIC_FUNCTION: LogicFunctionManifest = {
  universalIdentifier: '9d412d9e-2caf-487c-8b66-d1585883dd4e',
  sourceHandlerPath: 'src/logic-functions/greeting.function.ts',
  builtHandlerPath: 'src/logic-functions/greeting.function.mjs',
  builtHandlerChecksum: 'checksum',
  handlerName: 'default.config.handler',
  triggers: [DECLARED_TRIGGER, WORKSPACE_TRIGGER].map(
    (universalIdentifier) => ({
      universalIdentifier,
      type: 'CRON',
      settings: { pattern: '0 9 * * 1' },
    }),
  ),
};

describe('findUndeclaredLogicFunctionTriggers', () => {
  it('should name the file a trigger added in the workspace is missing from', () => {
    expect(
      findUndeclaredLogicFunctionTriggers({
        manifest: { logicFunctions: [LOGIC_FUNCTION] },
        files: [
          {
            folder: FileFolder.Source,
            path: 'src/constants/universal-identifiers.ts',
            content: Buffer.from(
              `export const TRIGGER = '${DECLARED_TRIGGER.toUpperCase()}';`,
            ).toString('base64'),
            encoding: 'base64',
          },
        ],
      }),
    ).toEqual([
      {
        kind: 'logicFunction',
        universalIdentifier: WORKSPACE_TRIGGER,
        reason: expect.stringContaining(LOGIC_FUNCTION.sourceHandlerPath),
      },
    ]);
  });
});
