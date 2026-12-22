import { SettingsBillingPlanComparisonTableRow } from '@/settings/billing/components/internal/SettingsBillingPlanComparisonTableRow';
import { SETTINGS_BILLING_PLAN_COMPARISON_ROWS } from '@/settings/billing/constants/SettingsBillingPlanComparisonRows';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { BillingPlanKey } from '~/generated-metadata/graphql';
import { messages } from '~/locales/generated/en';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const THREE_PLAN_PACKAGING_FEATURE_LABELS = [
  'Call Recorder',
  'LinkedIn messaging',
  'Index management',
];

const renderComparisonRows = (planKeys: BillingPlanKey[]) =>
  render(
    <I18nProvider i18n={i18n}>
      {SETTINGS_BILLING_PLAN_COMPARISON_ROWS.map((row, rowIndex) => (
        <SettingsBillingPlanComparisonTableRow
          key={rowIndex}
          planKeys={planKeys}
          row={row}
        />
      ))}
    </I18nProvider>,
  );

describe('SettingsBillingPlanComparisonTableRow', () => {
  it('should hide the three-plan packaging rows when none of its plans is compared', () => {
    renderComparisonRows([
      BillingPlanKey.PRO_V2,
      BillingPlanKey.ORGANIZATION_V2,
    ]);

    for (const featureLabel of THREE_PLAN_PACKAGING_FEATURE_LABELS) {
      expect(screen.queryByText(featureLabel)).not.toBeInTheDocument();
    }
    expect(screen.getByText('Workspace credits')).toBeInTheDocument();
    expect(screen.getByText('4 credits/user/month')).toBeInTheDocument();
  });

  it('should show the three-plan packaging rows next to Organization and Enterprise', () => {
    renderComparisonRows([
      BillingPlanKey.PRO_V2,
      BillingPlanKey.ORGANIZATION_V3,
      BillingPlanKey.ENTERPRISE_V2,
    ]);

    for (const featureLabel of THREE_PLAN_PACKAGING_FEATURE_LABELS) {
      expect(screen.getByText(featureLabel)).toBeInTheDocument();
    }
    expect(screen.getByText('No free hours')).toBeInTheDocument();
    expect(screen.getByText('10 free hours/user/month')).toBeInTheDocument();
    expect(screen.getByText('20 free hours/user/month')).toBeInTheDocument();
    expect(screen.getByText('2 credits/user/month')).toBeInTheDocument();
    expect(screen.getByText('≈ 200 AI tasks/week')).toBeInTheDocument();
  });

  it('should keep the three-plan packaging rows for a subscriber of an off-sale plan', () => {
    renderComparisonRows([
      BillingPlanKey.ORGANIZATION_V2,
      BillingPlanKey.PRO_V2,
      BillingPlanKey.ORGANIZATION_V3,
      BillingPlanKey.ENTERPRISE_V2,
    ]);

    expect(screen.getAllByText('20 free hours/user/month')).toHaveLength(2);
    expect(screen.getAllByText('1 free account/user')).toHaveLength(3);
  });
});
