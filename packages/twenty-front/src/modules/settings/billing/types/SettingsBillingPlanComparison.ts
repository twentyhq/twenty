import { type MessageDescriptor } from '@lingui/core';
import {
  type BillingPlanKey,
  type SubscriptionInterval,
} from '~/generated-metadata/graphql';

export type SettingsBillingComparedPlanKey = Exclude<
  BillingPlanKey,
  BillingPlanKey.APP_DEVELOPER
>;

export type SettingsBillingPlanInterval =
  | SubscriptionInterval.Month
  | SubscriptionInterval.Year;

export type SettingsBillingComparedPlanKeys = [
  SettingsBillingComparedPlanKey,
  SettingsBillingComparedPlanKey,
];

export type SettingsBillingPlanPrices = Record<
  BillingPlanKey,
  Record<SettingsBillingPlanInterval, number>
>;

export type SettingsBillingPlanComparisonCell =
  | { kind: 'excluded' }
  | { kind: 'included' }
  | { detail?: MessageDescriptor; kind: 'text'; text: MessageDescriptor };

export type SettingsBillingPlanComparisonCategoryRow = {
  title: MessageDescriptor;
  type: 'category';
};

export type SettingsBillingPlanComparisonFeatureRow = {
  featureLabel: MessageDescriptor;
  plans: Record<
    SettingsBillingComparedPlanKey,
    SettingsBillingPlanComparisonCell
  >;
  type: 'feature';
};

export type SettingsBillingPlanComparisonRow =
  | SettingsBillingPlanComparisonCategoryRow
  | SettingsBillingPlanComparisonFeatureRow;
