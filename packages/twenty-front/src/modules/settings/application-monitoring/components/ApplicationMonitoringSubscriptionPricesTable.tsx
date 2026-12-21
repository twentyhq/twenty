import { useLingui } from '@lingui/react/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { themeCssVariables } from 'twenty-ui/theme';

import { type ApplicationMonitoringSubscriptions } from '@/settings/application-monitoring/types/ApplicationMonitoringSubscriptions';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

const PRICES_GRID_TEMPLATE_COLUMNS = 'minmax(0, 1fr) 136px 104px 80px 104px';

type ApplicationMonitoringSubscriptionPricesTableProps = {
  prices: ApplicationMonitoringSubscriptions['prices'];
};

export const ApplicationMonitoringSubscriptionPricesTable = ({
  prices,
}: ApplicationMonitoringSubscriptionPricesTableProps) => {
  const { t, i18n } = useLingui();

  const formatCents = (cents: number) =>
    i18n.number(cents / 100, {
      style: 'currency',
      currency: doNotTranslate('USD'),
    });

  const formatUnitPrice = ({
    amountCents,
    per,
  }: Pick<
    ApplicationMonitoringSubscriptions['prices'][number],
    'amountCents' | 'per'
  >) => {
    const amount = formatCents(amountCents);

    switch (per) {
      case ApplicationBillingPriceUnit.WORKSPACE_MEMBER:
        return t`${amount} / member`;
      case ApplicationBillingPriceUnit.CONNECTED_ACCOUNT:
        return t`${amount} / account`;
      default:
        return amount;
    }
  };

  return (
    <Table>
      <TableRow gridTemplateColumns={PRICES_GRID_TEMPLATE_COLUMNS}>
        <TableHeader>{t`Price`}</TableHeader>
        <TableHeader align="right">{t`Unit price`}</TableHeader>
        <TableHeader align="right">{t`Subscriptions`}</TableHeader>
        <TableHeader align="right">{t`Trialing`}</TableHeader>
        <TableHeader align="right">{t`MRR`}</TableHeader>
      </TableRow>
      <TableBody>
        {prices.map((price) => (
          <TableRow
            key={price.priceUniversalIdentifier}
            gridTemplateColumns={PRICES_GRID_TEMPLATE_COLUMNS}
          >
            <TableCell color={themeCssVariables.font.color.primary}>
              {price.label}
            </TableCell>
            <TableCell align="right">{formatUnitPrice(price)}</TableCell>
            <TableCell align="right">
              {i18n.number(price.activeSubscriptionCount)}
            </TableCell>
            <TableCell align="right">
              {i18n.number(price.trialingSubscriptionCount)}
            </TableCell>
            <TableCell align="right">
              {formatCents(price.monthlyRecurringRevenueCents)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
