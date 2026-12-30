import { defineLambdaSandboxHandler } from 'src/engine/core-modules/lambda-sandbox/utils/define-lambda-sandbox-handler.util';

const canSignalParent = () => {
  try {
    process.kill(process.ppid, 0);

    return true;
  } catch {
    return false;
  }
};

export const handler = defineLambdaSandboxHandler(async () => ({
  canSignalParent: canSignalParent(),
  canLoadSqlite: process.getBuiltinModule('node:sqlite') !== undefined,
  environmentVariableNames: Object.keys(process.env),
}));
