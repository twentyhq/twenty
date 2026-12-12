import { type ApplicationHealthCheckResult } from '@/application/applicationHealthType';

export type CheckConnectionPayload = {
  connectionProviderId: string;
  connectionProviderName: string;
  connectedAccountId: string;
};

export type CheckConnectionResult = ApplicationHealthCheckResult;
