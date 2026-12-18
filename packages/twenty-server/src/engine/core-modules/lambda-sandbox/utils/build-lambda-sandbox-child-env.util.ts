import { LAMBDA_SANDBOX_CHILD_ENVIRONMENT_VARIABLE } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-child-environment-variable.constant';

export const buildLambdaSandboxChildEnv = ({
  writableDirectory,
  egressProxyUrl,
}: {
  writableDirectory: string;
  egressProxyUrl?: string;
}): NodeJS.ProcessEnv => {
  const childEnv: NodeJS.ProcessEnv = {
    [LAMBDA_SANDBOX_CHILD_ENVIRONMENT_VARIABLE]: 'true',
    HOME: writableDirectory,
    TMPDIR: writableDirectory,
  };

  if (egressProxyUrl !== undefined) {
    childEnv.NODE_USE_ENV_PROXY = '1';
    childEnv.HTTP_PROXY = egressProxyUrl;
    childEnv.HTTPS_PROXY = egressProxyUrl;
    childEnv.NO_PROXY = '';
  }

  return childEnv;
};
