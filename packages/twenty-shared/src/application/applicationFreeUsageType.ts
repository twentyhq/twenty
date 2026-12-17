import { type APPLICATION_FREE_USAGE_PERIODS } from '@/application/constants/ApplicationFreeUsagePeriods';
import { type APPLICATION_FREE_USAGE_SCOPES } from '@/application/constants/ApplicationFreeUsageScopes';
import { type UsageOperationTypeValue } from '@/application/usageOperationTypesType';

export type ApplicationFreeUsageScope =
  (typeof APPLICATION_FREE_USAGE_SCOPES)[number];

export type ApplicationFreeUsagePeriod =
  (typeof APPLICATION_FREE_USAGE_PERIODS)[number];

export type ApplicationFreeUsage = {
  key: string;
  label: string;
  creditsMicro: number;
  per: ApplicationFreeUsageScope;
  period: ApplicationFreeUsagePeriod;
  // Omitted, the entry covers all of the app's usage; listed types share one pot
  operationTypes?: UsageOperationTypeValue[];
  // Omitted, the entry applies on every plan
  planKeys?: string[];
};
