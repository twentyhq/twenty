import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { BILLING_MODAL_IDS } from '@/settings/billing/constants/BillingModalIds';
import { DialogInstance } from '@/ui/layout/dialog/components/DialogInstance';
import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import {
  CREDIT_ONE_TIME_TOP_UP_CREDIT_AMOUNT_RANGE,
  CREDIT_ONE_TIME_TOP_UP_UNIT_PRICE_CENTS,
} from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { IconExternalLink, IconMinus, IconPlus } from 'twenty-ui/icon';
import { Button, Field, NumberField } from 'twenty-ui/primitives/input';
import { Dialog } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledTotalRow = styled.div`
  align-items: baseline;
  border-top: 1px solid ${themeCssVariables.border.color.medium};
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  padding-top: ${themeCssVariables.spacing[3]};
`;

const StyledTotalLabel = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  flex: 1 1 auto;
  font-size: ${themeCssVariables.font.size.md};
`;

const StyledTotalAmount = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledTotalTaxNote = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledActionSlot = styled.div`
  flex: 1;
`;

type CreditOneTimeTopUpModalProps = {
  creditAmount: number | null;
  isPaymentActionRequired: boolean;
  isPurchasing: boolean;
  onCancel: () => void;
  onCreditAmountChange: (creditAmount: number | null) => void;
  onOpenPaymentPage: () => void;
  onPurchase: () => void;
};

export const CreditOneTimeTopUpModal = ({
  creditAmount,
  isPaymentActionRequired,
  isPurchasing,
  onCancel,
  onCreditAmountChange,
  onOpenPaymentPage,
  onPurchase,
}: CreditOneTimeTopUpModalProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { formatNumber } = useNumberFormat();
  const { minimum, maximum } = CREDIT_ONE_TIME_TOP_UP_CREDIT_AMOUNT_RANGE;

  const formatPriceInCents = (priceInCents: number) =>
    formatNumber(priceInCents / 100, { decimals: 2, minimumDecimals: 2 });

  const minimumDisplay = formatNumber(minimum);
  const maximumDisplay = formatNumber(maximum);
  const unitPriceDisplay = formatPriceInCents(
    CREDIT_ONE_TIME_TOP_UP_UNIT_PRICE_CENTS,
  );
  const totalPriceDisplay = formatPriceInCents(
    (creditAmount ?? 0) * CREDIT_ONE_TIME_TOP_UP_UNIT_PRICE_CENTS,
  );

  const purchaseButtonTitle = isDefined(creditAmount)
    ? plural(creditAmount, {
        one: `Buy ${formatNumber(creditAmount)} credit`,
        other: `Buy ${formatNumber(creditAmount)} credits`,
      })
    : t`Buy credits`;

  return (
    <DialogInstance
      dialogId={BILLING_MODAL_IDS.creditOneTimeTopUp}
      dismissible={!isPurchasing}
      renderInDocumentBody
    >
      {({ onKeyDown }) => (
        <Dialog.Popup
          onKeyDown={onKeyDown}
          size="compact"
          data-globally-prevent-click-outside
        >
          {isPaymentActionRequired ? (
            <>
              <Dialog.Header>
                <Dialog.Title>{t`Confirm your payment`}</Dialog.Title>
                <Dialog.Description>
                  {t`Your bank asks you to confirm this payment on a secure page. Credits are added once it goes through.`}
                </Dialog.Description>
              </Dialog.Header>
              <Dialog.Footer>
                <StyledActionSlot>
                  <Button
                    onClick={onCancel}
                    fullWidth
                    variant="outline"
                  >{t`Cancel`}</Button>
                </StyledActionSlot>
                <StyledActionSlot>
                  <Button
                    onClick={onOpenPaymentPage}
                    fullWidth
                    variant="solid"
                    color="accent"
                    endIcon={<IconExternalLink />}
                  >{t`Confirm payment`}</Button>
                </StyledActionSlot>
              </Dialog.Footer>
            </>
          ) : (
            <>
              <Dialog.Header>
                <Dialog.Title>{t`Buy one-time credits`}</Dialog.Title>
                <Dialog.Description>
                  {t`Charged once, now, to your saved payment method. They don't renew and don't expire, unlike your monthly credits.`}
                </Dialog.Description>
              </Dialog.Header>
              <Dialog.Body>
                <StyledBody>
                  <Field.Root>
                    <Field.Label>{t`Credits`}</Field.Label>
                    <NumberField.Root
                      value={creditAmount}
                      onValueChange={onCreditAmountChange}
                      min={minimum}
                      max={maximum}
                      step={1}
                      format={{ maximumFractionDigits: 0 }}
                      disabled={isPurchasing}
                    >
                      <NumberField.Group>
                        <NumberField.Decrement aria-label={t`Fewer credits`}>
                          <IconMinus size={theme.icon.size.md} />
                        </NumberField.Decrement>
                        <NumberField.Input />
                        <NumberField.Increment aria-label={t`More credits`}>
                          <IconPlus size={theme.icon.size.md} />
                        </NumberField.Increment>
                      </NumberField.Group>
                    </NumberField.Root>
                    <Field.Description>
                      {t`From ${minimumDisplay} to ${maximumDisplay} credits, $${unitPriceDisplay} per credit.`}
                    </Field.Description>
                  </Field.Root>
                  <StyledTotalRow>
                    <StyledTotalLabel>{t`Total`}</StyledTotalLabel>
                    <StyledTotalAmount>${totalPriceDisplay}</StyledTotalAmount>
                    <StyledTotalTaxNote>{t`before tax`}</StyledTotalTaxNote>
                  </StyledTotalRow>
                </StyledBody>
              </Dialog.Body>
              <Dialog.Footer>
                <StyledActionSlot>
                  <Button
                    onClick={onCancel}
                    fullWidth
                    disabled={isPurchasing}
                    variant="outline"
                  >{t`Cancel`}</Button>
                </StyledActionSlot>
                <StyledActionSlot>
                  <Button
                    onClick={onPurchase}
                    fullWidth
                    disabled={!isDefined(creditAmount)}
                    loading={isPurchasing}
                    variant="solid"
                    color="accent"
                  >
                    {purchaseButtonTitle}
                  </Button>
                </StyledActionSlot>
              </Dialog.Footer>
            </>
          )}
        </Dialog.Popup>
      )}
    </DialogInstance>
  );
};
