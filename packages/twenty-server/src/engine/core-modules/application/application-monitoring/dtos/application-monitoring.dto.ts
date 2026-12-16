import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

import { type ApplicationBillingPrice } from 'twenty-shared/application';

import { ApplicationBillingPriceUnitEnum } from 'src/engine/core-modules/application/dtos/application-billing-price-unit.enum';

@ObjectType('ApplicationMonitoringActivityBucket')
export class ApplicationMonitoringActivityBucketDTO {
  @Field(() => Date)
  bucketStart: Date;

  @Field(() => Int)
  errorCount: number;

  @Field(() => Int)
  rateLimitedRequestCount: number;

  @Field(() => Int)
  rateLimitedJobCount: number;
}

@ObjectType('ApplicationMonitoringLifecycleBucket')
export class ApplicationMonitoringLifecycleBucketDTO {
  @Field(() => Date)
  bucketStart: Date;

  @Field(() => Int)
  installCount: number;

  @Field(() => Int)
  upgradeCount: number;

  @Field(() => Int)
  uninstallCount: number;

  @Field(() => Int)
  failedCount: number;
}

@ObjectType('ApplicationMonitoringCreditBucket')
export class ApplicationMonitoringCreditBucketDTO {
  @Field(() => Date)
  bucketStart: Date;

  // A string, not the enum: apps record operations they declare themselves
  @Field(() => String)
  operationType: string;

  @Field(() => String, { nullable: true })
  operationLabel: string | null;

  @Field(() => Float)
  creditsUsed: number;
}

@ObjectType('ApplicationMonitoringIssue')
export class ApplicationMonitoringIssueDTO {
  @Field(() => String)
  level: string;

  @Field(() => String)
  source: string;

  @Field(() => String)
  errorCode: string;

  @Field(() => String)
  logicFunctionName: string;

  @Field(() => [String])
  versions: string[];

  @Field(() => Int)
  eventCount: number;

  @Field(() => Int)
  affectedInstallCount: number;

  @Field(() => Date)
  lastSeenAt: Date;
}

@ObjectType('ApplicationMonitoringVersion')
export class ApplicationMonitoringVersionDTO {
  @Field(() => String)
  version: string;

  @Field(() => Int)
  runCount: number;

  @Field(() => Int)
  failedRunCount: number;

  @Field(() => Int)
  activeInstallCount: number;
}

@ObjectType('ApplicationMonitoringFunction')
export class ApplicationMonitoringFunctionDTO {
  @Field(() => String)
  logicFunctionName: string;

  @Field(() => Int)
  runCount: number;

  @Field(() => Int)
  failedRunCount: number;

  @Field(() => Float)
  p95DurationMs: number;
}

@ObjectType('ApplicationMonitoringSubscriptionPrice')
export class ApplicationMonitoringSubscriptionPriceDTO {
  @Field(() => String)
  priceUniversalIdentifier: string;

  @Field(() => String)
  label: string;

  @Field(() => Int)
  amountCents: number;

  @Field(() => ApplicationBillingPriceUnitEnum, { nullable: true })
  per: NonNullable<ApplicationBillingPrice['per']> | null;

  @Field(() => Int)
  activeSubscriptionCount: number;

  @Field(() => Int)
  trialingSubscriptionCount: number;

  @Field(() => Int)
  billedQuantity: number;

  @Field(() => Int)
  monthlyRecurringRevenueCents: number;
}

@ObjectType('ApplicationMonitoringSubscriptions')
export class ApplicationMonitoringSubscriptionsDTO {
  @Field(() => Int)
  activeSubscriptionCount: number;

  @Field(() => Int)
  trialingSubscriptionCount: number;

  @Field(() => Int)
  monthlyRecurringRevenueCents: number;

  @Field(() => [ApplicationMonitoringSubscriptionPriceDTO])
  prices: ApplicationMonitoringSubscriptionPriceDTO[];
}

@ObjectType('ApplicationMonitoring')
export class ApplicationMonitoringDTO {
  @Field(() => Date)
  periodStart: Date;

  @Field(() => Date)
  periodEnd: Date;

  @Field(() => Int)
  bucketSizeInSeconds: number;

  @Field(() => Int)
  lookbackInHours: number;

  @Field(() => Int)
  runCount: number;

  @Field(() => Int)
  failedRunCount: number;

  @Field(() => Int)
  lifecycleFailureCount: number;

  @Field(() => Int)
  rateLimitEventCount: number;

  @Field(() => Float, { nullable: true })
  creditsUsed: number | null;

  @Field(() => [ApplicationMonitoringActivityBucketDTO])
  activity: ApplicationMonitoringActivityBucketDTO[];

  @Field(() => [ApplicationMonitoringLifecycleBucketDTO])
  lifecycle: ApplicationMonitoringLifecycleBucketDTO[];

  @Field(() => [ApplicationMonitoringCreditBucketDTO], { nullable: true })
  creditUsage: ApplicationMonitoringCreditBucketDTO[] | null;

  // Null when the app has no active or trialing subscription, or they could not be loaded
  @Field(() => ApplicationMonitoringSubscriptionsDTO, { nullable: true })
  subscriptions: ApplicationMonitoringSubscriptionsDTO | null;

  @Field(() => [ApplicationMonitoringIssueDTO])
  issues: ApplicationMonitoringIssueDTO[];

  @Field(() => [ApplicationMonitoringVersionDTO])
  versions: ApplicationMonitoringVersionDTO[];

  @Field(() => [ApplicationMonitoringFunctionDTO])
  functions: ApplicationMonitoringFunctionDTO[];
}
