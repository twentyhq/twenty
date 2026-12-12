const UNKNOWN_ACCOUNT_ID = 'unknown-account';

// The execution role lives in the account that owns the functions, so its ARN names that account.
const getAccountIdFromRoleArn = (lambdaRoleArn: string): string =>
  lambdaRoleArn.split(':')[4] || UNKNOWN_ACCOUNT_ID;

export const getLambdaFunctionCacheKey = ({
  lambdaRoleArn,
  region,
  functionName,
}: {
  lambdaRoleArn: string;
  region: string;
  functionName: string;
}): string =>
  `lambda-function:${getAccountIdFromRoleArn(lambdaRoleArn)}:${region}:${functionName}`;
