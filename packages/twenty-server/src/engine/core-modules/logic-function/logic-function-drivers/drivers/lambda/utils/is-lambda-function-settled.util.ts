import { type FunctionConfiguration } from '@aws-sdk/client-lambda';

// Until an update succeeds, invokes run on the previous configuration, VPC included.
export const isLambdaFunctionSettled = (
  configuration: FunctionConfiguration | undefined,
): boolean =>
  configuration?.State === 'Active' &&
  configuration.LastUpdateStatus !== 'InProgress' &&
  configuration.LastUpdateStatus !== 'Failed';
