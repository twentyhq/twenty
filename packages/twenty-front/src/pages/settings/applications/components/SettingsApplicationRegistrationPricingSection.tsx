import { useMutation } from '@apollo/client/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS } from 'twenty-shared/application';
import { useToast } from 'twenty-ui/components/feedback';
import { IconButton } from 'twenty-ui/components/input';
import { Section } from 'twenty-ui/components/layout';
import { IconPlus, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { z } from 'zod';

import { Select } from '@/ui/input/components/Select';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import {
  type ApplicationBillingPrice,
  ApplicationBillingPriceUnit,
  UpdateApplicationRegistrationBillingDocument,
} from '~/generated-metadata/graphql';
import { type ApplicationRegistrationPriceFormValues } from '~/pages/settings/applications/types/ApplicationRegistrationPriceFormValues';
import { buildApplicationBillingPriceInputs } from '~/pages/settings/applications/utils/buildApplicationBillingPriceInputs';
import { buildApplicationRegistrationPriceFormValues } from '~/pages/settings/applications/utils/buildApplicationRegistrationPriceFormValues';

const StyledPrices = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledPrice = styled.div`
  align-items: flex-end;
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: minmax(0, 1fr) 120px 180px auto;
`;

const StyledButtons = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  margin-top: ${themeCssVariables.spacing[5]};
`;

type SettingsApplicationRegistrationPricingSectionProps = {
  applicationRegistrationId: string;
  billingPrices: Pick<
    ApplicationBillingPrice,
    'universalIdentifier' | 'label' | 'amountCents' | 'per'
  >[];
};

type FormValues = {
  prices: ApplicationRegistrationPriceFormValues[];
};

export const SettingsApplicationRegistrationPricingSection = ({
  applicationRegistrationId,
  billingPrices,
}: SettingsApplicationRegistrationPricingSectionProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();

  const [updateBilling, { loading }] = useMutation(
    UpdateApplicationRegistrationBillingDocument,
  );

  const validationSchema = z.object({
    prices: z.array(
      z.object({
        universalIdentifier: z.string().nullable(),
        label: z
          .string()
          .trim()
          .min(1, t`Label is required`),
        amount: z.string().refine(
          (amount) => {
            const amountCents = Math.round(Number(amount) * 100);

            return (
              /^\d+(\.\d{1,2})?$/.test(amount) &&
              amountCents > 0 &&
              amountCents <= MAX_APPLICATION_BILLING_PRICE_AMOUNT_CENTS
            );
          },
          t`Invalid amount`,
        ),
        per: z.enum(ApplicationBillingPriceUnit).nullable(),
      }),
    ),
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<FormValues>({
    mode: 'onSubmit',
    resolver: zodResolver(validationSchema),
    defaultValues: {
      prices: buildApplicationRegistrationPriceFormValues(billingPrices),
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'prices' });

  const submit = handleSubmit(async ({ prices }) => {
    try {
      const result = await updateBilling({
        variables: {
          input: {
            id: applicationRegistrationId,
            billingPrices: buildApplicationBillingPriceInputs(prices),
          },
        },
      });

      reset({
        prices: buildApplicationRegistrationPriceFormValues(
          result.data?.updateApplicationRegistrationBilling.billingPrices ?? [],
        ),
      });
      enqueueToast({ status: 'success', children: t`Prices updated` });
    } catch {
      enqueueToast({ status: 'error', children: t`Error updating prices` });
    }
  });

  const unitOptions = [
    { label: t`Workspace`, value: null },
    { label: t`Member`, value: ApplicationBillingPriceUnit.WORKSPACE_MEMBER },
    {
      label: t`Connected account`,
      value: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
    },
  ];

  return (
    <Section.Root>
      <Section.Header
        title={t`Pricing`}
        description={t`Monthly prices for new installations. Existing installations keep the price they accepted.`}
      />
      <form onSubmit={submit}>
        <StyledPrices>
          {fields.map((field, index) => (
            <StyledPrice key={field.id}>
              <Controller
                name={`prices.${index}.label`}
                control={control}
                render={({
                  field: { value, onChange },
                  fieldState: { error },
                }) => (
                  <SettingsTextInput
                    instanceId={`application-registration-price-label-${field.id}`}
                    label={t`Label`}
                    placeholder={t`Per member`}
                    value={value}
                    onChange={onChange}
                    error={error?.message}
                    fullWidth
                  />
                )}
              />
              <Controller
                name={`prices.${index}.amount`}
                control={control}
                render={({
                  field: { value, onChange },
                  fieldState: { error },
                }) => (
                  <SettingsTextInput
                    instanceId={`application-registration-price-amount-${field.id}`}
                    label={t`Amount`}
                    leftAdornment="$"
                    placeholder="10"
                    value={value}
                    onChange={onChange}
                    error={error?.message}
                    fullWidth
                  />
                )}
              />
              <Controller
                name={`prices.${index}.per`}
                control={control}
                render={({ field: { value, onChange } }) => (
                  <Select
                    dropdownId={`application-registration-price-unit-${field.id}`}
                    label={t`Billed per`}
                    options={unitOptions}
                    value={value}
                    onChange={onChange}
                    fullWidth
                  />
                )}
              />
              <IconButton
                aria-label={t`Remove price`}
                onClick={() => remove(index)}
                variant="ghost"
              >
                <IconTrash />
              </IconButton>
            </StyledPrice>
          ))}
        </StyledPrices>
        <StyledButtons>
          <Button
            startIcon={<IconPlus />}
            onClick={() =>
              append({
                universalIdentifier: null,
                label: '',
                amount: '',
                per: null,
              })
            }
          >{t`Add price`}</Button>
          <Button
            type="submit"
            color="accent"
            variant="solid"
            disabled={!isDirty || loading}
          >{t`Save`}</Button>
        </StyledButtons>
      </form>
    </Section.Root>
  );
};
