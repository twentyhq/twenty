import { type ApplicationFreeUsageScope } from '@/application/applicationFreeUsageType';
import { APPLICATION_FREE_USAGE_SCOPES } from '@/application/constants/ApplicationFreeUsageScopes';

export const isApplicationFreeUsageScope = (
  value: unknown,
): value is ApplicationFreeUsageScope =>
  APPLICATION_FREE_USAGE_SCOPES.some((scope) => scope === value);
