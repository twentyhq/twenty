import { SETTINGS_BILLING_LOG_RETENTION_COMPARISON_ROW } from '@/settings/billing/constants/SettingsBillingLogRetentionComparisonRow';
import { SETTINGS_BILLING_SHORT_LOG_RETENTION_TEXT } from '@/settings/billing/constants/SettingsBillingShortLogRetentionText';
import { type BillingPlanKey } from '~/generated-metadata/graphql';

export const isLogRetentionShortenedOnPlanSwitch = ({
  currentPlanKey,
  targetPlanKey,
}: {
  currentPlanKey: BillingPlanKey;
  targetPlanKey: BillingPlanKey;
}) => {
  const { plans } = SETTINGS_BILLING_LOG_RETENTION_COMPARISON_ROW;

  return (
    plans[currentPlanKey].text !== SETTINGS_BILLING_SHORT_LOG_RETENTION_TEXT &&
    plans[targetPlanKey].text === SETTINGS_BILLING_SHORT_LOG_RETENTION_TEXT
  );
};
