import { useMutation } from '@apollo/client/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { type ApplicationRegistrationOperationAmountFormValues } from '@/settings/applications/types/ApplicationRegistrationOperationAmountFormValues';
import { buildApplicationBillingOperationAmountInputs } from '@/settings/applications/utils/buildApplicationBillingOperationAmountInputs';
import { buildApplicationRegistrationOperationAmountFormValues } from '@/settings/applications/utils/buildApplicationRegistrationOperationAmountFormValues';
import { getApplicationRegistrationOperationAmountsFormSchema } from '@/settings/applications/validation-schemas/applicationRegistrationOperationAmountsFormSchema';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import {
  type ApplicationBillingOperationAmount,
  UpdateApplicationRegistrationBillingDocument,
} from '~/generated-metadata/graphql';

const StyledOperations = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledButtons = styled.div`
  display: flex;
  margin-top: ${themeCssVariables.spacing[5]};
`;

type SettingsApplicationRegistrationOperationAmountsSectionProps = {
  applicationRegistrationId: string;
  billingOperationAmounts: Pick<
    ApplicationBillingOperationAmount,
    'operation' | 'label' | 'creditsPerUnitMicro'
  >[];
};

type FormValues = {
  operations: ApplicationRegistrationOperationAmountFormValues[];
};

export const SettingsApplicationRegistrationOperationAmountsSection = ({
  applicationRegistrationId,
  billingOperationAmounts,
}: SettingsApplicationRegistrationOperationAmountsSectionProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();

  const [updateBilling, { loading }] = useMutation(
    UpdateApplicationRegistrationBillingDocument,
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<FormValues>({
    mode: 'onSubmit',
    resolver: zodResolver(
      getApplicationRegistrationOperationAmountsFormSchema(),
    ),
    defaultValues: {
      operations: buildApplicationRegistrationOperationAmountFormValues(
        billingOperationAmounts,
      ),
    },
  });

  const { fields } = useFieldArray({ control, name: 'operations' });

  const submit = handleSubmit(async ({ operations }) => {
    const updatedBillingOperationAmounts = await updateBilling({
      variables: {
        input: {
          id: applicationRegistrationId,
          billingOperationAmounts:
            buildApplicationBillingOperationAmountInputs(operations),
        },
      },
    })
      .then(
        ({ data }) =>
          data?.updateApplicationRegistrationBilling.billingOperationAmounts,
      )
      .catch(() => undefined);

    if (!isDefined(updatedBillingOperationAmounts)) {
      enqueueToast({
        status: 'error',
        children: t`Error updating operation credits`,
      });

      return;
    }

    reset({
      operations: buildApplicationRegistrationOperationAmountFormValues(
        updatedBillingOperationAmounts,
      ),
    });
    enqueueToast({
      status: 'success',
      children: t`Operation credits updated`,
    });
  });

  return (
    <Section.Root>
      <Section.Header
        title={t`Operation credits`}
        description={t`Credits charged per unit of each operation when the application sends no amount, for new installations. Existing installations keep the amount they accepted.`}
      />
      <form onSubmit={submit}>
        <StyledOperations>
          {fields.map((field, index) => (
            <Controller
              key={field.id}
              name={`operations.${index}.credits`}
              control={control}
              render={({
                field: { value, onChange },
                fieldState: { error },
              }) => (
                <SettingsTextInput
                  instanceId={`application-registration-operation-credits-${field.id}`}
                  label={field.label}
                  placeholder="0.05"
                  value={value}
                  onChange={onChange}
                  error={error?.message}
                  disabled={loading}
                  fullWidth
                />
              )}
            />
          ))}
        </StyledOperations>
        <StyledButtons>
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
