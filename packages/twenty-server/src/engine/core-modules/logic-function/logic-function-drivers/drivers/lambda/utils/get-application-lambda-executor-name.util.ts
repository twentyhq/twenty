import { createHash } from 'crypto';

const APPLICATION_LAMBDA_EXECUTOR_NAME_PREFIX = 'app';
// Lambda names cap at 64 characters. Two workspaces must never collide on one, so this keeps 160 bits.
const APPLICATION_LAMBDA_EXECUTOR_HASH_LENGTH = 40;

export const getApplicationLambdaExecutorName = ({
  workspaceId,
  applicationUniversalIdentifier,
}: {
  workspaceId: string;
  applicationUniversalIdentifier: string;
}): string => {
  const hash = createHash('sha256')
    .update(JSON.stringify([workspaceId, applicationUniversalIdentifier]))
    .digest('hex')
    .slice(0, APPLICATION_LAMBDA_EXECUTOR_HASH_LENGTH);

  return `${APPLICATION_LAMBDA_EXECUTOR_NAME_PREFIX}-${hash}`;
};
