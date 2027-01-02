import { SettingsFormTextInput } from '@/settings/components/SettingsFormTextInput';
import { useMutation } from '@apollo/client/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Fragment } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { IconButton } from 'twenty-ui/components/input';
import { Section } from 'twenty-ui/components/layout';
import { IconPlus, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { type ApplicationRegistrationOperationAmountFormValues } from '@/settings/applications/types/ApplicationRegistrationOperationAmountFormValues';
import { buildApplicationBillingOperationAmountInputs } from '@/settings/applications/utils/buildApplicationBillingOperationAmountInputs';
import { buildApplicationRegistrationOperationAmountFormValues } from '@/settings/applications/utils/buildApplicationRegistrationOperationAmountFormValues';
import { getApplicationRegistrationOperationAmountsFormSchema } from '@/settings/applications/validation-schemas/applicationRegistrationOperationAmountsFormSchema';
import {
  type ApplicationBillingOperationAmount,
  ApplicationBillingOperationAmountStatus,
  UpdateApplicationRegistrationBillingDocument,
} from '~/generated-metadata/graphql';

const StyledOperations = styled.div`
  align-items: flex-end;
  column-gap: ${themeCssVariables.spacing[2]};
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  row-gap: ${themeCssVariables.spacing[4]};
`;

// A declared operation has no row action: it leaves that column to the other ones
const StyledDeclaredOperation = styled.div<{ hasRowActionColumn: boolean }>`
  grid-column: ${({ hasRowActionColumn }) =>
    hasRowActionColumn ? '1 / span 2' : '1 / -1'};
`;

// Starts the row: auto-placement would otherwise fill the action cell left free by a declared operation
const StyledUndeclaredOperationName = styled.div`
  grid-column: 1;
`;

const StyledButtons = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  margin-top: ${themeCssVariables.spacing[5]};
`;

type SettingsApplicationRegistrationOperationAmountsSectionProps = {
  applicationRegistrationId: string;
  billingOperationAmounts: Pick<
    ApplicationBillingOperationAmount,
    'operation' | 'label' | 'creditsPerUnitMicro' | 'status'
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

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'operations',
  });
  const hasUndeclaredOperation = fields.some(
    ({ status }) => status !== ApplicationBillingOperationAmountStatus.DECLARED,
  );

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
        description={t`Credits charged per unit of each operation when the application sends no amount, for new installations. Existing installations keep the amount they accepted. A pending operation applies once a published version declares it; a retired one is no longer declared by the latest version.`}
      />
      <form onSubmit={submit}>
        <StyledOperations>
          {fields.map((field, index) => {
            const isDeclared =
              field.status === ApplicationBillingOperationAmountStatus.DECLARED;
            const creditsInput = (
              <SettingsFormTextInput
                name={`operations.${index}.credits`}
                control={control}
                instanceId={`application-registration-operation-credits-${field.id}`}
                label={isDeclared ? field.label : t`Credits`}
                placeholder="0.05"
                disabled={loading}
              />
            );

            if (isDeclared) {
              return (
                <StyledDeclaredOperation
                  key={field.id}
                  hasRowActionColumn={hasUndeclaredOperation}
                >
                  {creditsInput}
                </StyledDeclaredOperation>
              );
            }

            return (
              <Fragment key={field.id}>
                <StyledUndeclaredOperationName>
                  <SettingsFormTextInput
                    name={`operations.${index}.operation`}
                    control={control}
                    instanceId={`application-registration-undeclared-operation-${field.id}`}
                    label={
                      field.status ===
                      ApplicationBillingOperationAmountStatus.RETIRED
                        ? t`Retired operation`
                        : t`Pending operation`
                    }
                    placeholder={doNotTranslate('enrichCompany')}
                    disabled={loading}
                  />
                </StyledUndeclaredOperationName>
                {creditsInput}
                <IconButton
                  aria-label={t`Remove operation`}
                  onClick={() => remove(index)}
                  variant="ghost"
                  disabled={loading}
                >
                  <IconTrash />
                </IconButton>
              </Fragment>
            );
          })}
        </StyledOperations>
        <StyledButtons>
          <Button
            startIcon={<IconPlus />}
            onClick={() =>
              append({
                operation: '',
                label: '',
                credits: '',
                status: ApplicationBillingOperationAmountStatus.PENDING,
              })
            }
            disabled={loading}
          >{t`Add operation`}</Button>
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
