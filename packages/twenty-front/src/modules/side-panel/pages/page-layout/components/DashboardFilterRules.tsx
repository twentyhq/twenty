import { DashboardFilterRule } from '@/side-panel/pages/page-layout/components/DashboardFilterRule';
import { type getDashboardFilterRules } from '@/side-panel/pages/page-layout/utils/getDashboardFilterRules';

type DashboardFilterRulesProps = {
  widgetId: string;
  rules: ReturnType<typeof getDashboardFilterRules>;
};

export const DashboardFilterRules = ({
  widgetId,
  rules,
}: DashboardFilterRulesProps) =>
  rules.map(({ filterId, bindingField }, index) => (
    <DashboardFilterRule
      key={filterId}
      widgetId={widgetId}
      filterId={filterId}
      bindingField={bindingField}
      isFirstCondition={index === 0}
    />
  ));
