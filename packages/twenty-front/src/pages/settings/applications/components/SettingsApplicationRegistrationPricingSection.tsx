import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { useFormatApplicationBillingPriceAmount } from '@/marketplace/hooks/useFormatApplicationBillingPriceAmount';
import { getApplicationBillingPriceUnitOptions } from '@/settings/applications/utils/getApplicationBillingPriceUnitOptions';
import {
  SettingsTableListSection,
  type SettingsTableListSectionColumn,
} from '@/settings/components/SettingsTableListSection';
import { type ApplicationBillingPrice } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

const StyledLabel = styled.div`
  color: ${themeCssVariables.font.color.primary};
  min-width: 0;
`;

type PricingSectionPrice = Pick<
  ApplicationBillingPrice,
  | 'universalIdentifier'
  | 'label'
  | 'amountCents'
  | 'currency'
  | 'per'
  | 'freeQuantity'
>;

type PricingSectionRow = PricingSectionPrice & { id: string };

type SettingsApplicationRegistrationPricingSectionProps = {
  applicationRegistrationId: string;
  billingPrices: PricingSectionPrice[];
};

const LabelCell = ({ item }: { item: PricingSectionRow }) => (
  <StyledLabel>
    <OverflowingTextWithTooltip text={item.label} />
  </StyledLabel>
);

const UnitCell = ({ item }: { item: PricingSectionRow }) =>
  getApplicationBillingPriceUnitOptions().find(
    ({ value }) => value === (item.per ?? null),
  )?.label;

const AmountCell = ({ item }: { item: PricingSectionRow }) => {
  const { formatApplicationBillingPriceAmount } =
    useFormatApplicationBillingPriceAmount();

  return formatApplicationBillingPriceAmount(item);
};

const FreeUnitsCell = ({ item }: { item: PricingSectionRow }) =>
  item.freeQuantity;

export const SettingsApplicationRegistrationPricingSection = ({
  applicationRegistrationId,
  billingPrices,
}: SettingsApplicationRegistrationPricingSectionProps) => {
  const { t } = useLingui();
  const navigateSettings = useNavigateSettings();

  const columns: SettingsTableListSectionColumn<PricingSectionRow>[] = [
    { label: t`Label`, overflow: 'hidden', Cell: LabelCell },
    { label: t`Billed per`, Cell: UnitCell },
    { label: t`Amount`, Cell: AmountCell },
    { label: t`Free units`, Cell: FreeUnitsCell },
  ];

  return (
    <SettingsTableListSection
      title={t`Pricing`}
      description={t`Monthly prices for new installations. Existing installations keep the price they accepted.`}
      items={billingPrices.map((billingPrice) => ({
        ...billingPrice,
        id: billingPrice.universalIdentifier,
      }))}
      columns={columns}
      gridAutoColumns="3fr 2fr 2fr 2fr"
      showRowChevron
      getRowLink={({ universalIdentifier }) =>
        getSettingsPath(SettingsPath.ApplicationRegistrationPriceDetail, {
          applicationRegistrationId,
          priceUniversalIdentifier: universalIdentifier,
        })
      }
      footerButtonLabel={t`Add price`}
      onFooterButtonClick={() =>
        navigateSettings(SettingsPath.ApplicationRegistrationNewPrice, {
          applicationRegistrationId,
        })
      }
    />
  );
};
