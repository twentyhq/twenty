import { useMutation } from '@apollo/client/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { APPLICATION_REGISTRATION_CONFIG_TAB_ID } from '@/settings/application-registrations/constants/ApplicationRegistrationConfigTabId';
import { type ApplicationRegistrationPriceFormValues } from '@/settings/applications/types/ApplicationRegistrationPriceFormValues';
import { buildApplicationBillingPriceInput } from '@/settings/applications/utils/buildApplicationBillingPriceInput';
import { buildApplicationRegistrationPriceFormValues } from '@/settings/applications/utils/buildApplicationRegistrationPriceFormValues';
import { getApplicationBillingPriceFreeQuantityLabel } from '@/settings/applications/utils/getApplicationBillingPriceFreeQuantityLabel';
import { getApplicationBillingPriceUnitOptions } from '@/settings/applications/utils/getApplicationBillingPriceUnitOptions';
import { getApplicationRegistrationPriceFormSchema } from '@/settings/applications/validation-schemas/applicationRegistrationPriceFormSchema';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SETTINGS_DEVELOPERS_PAGE } from '@/settings/developers/constants/SettingsDevelopersPage';
import { SETTINGS_DEVELOPERS_TABS } from '@/settings/developers/constants/SettingsDevelopersTabs';
import { Select } from '@/ui/input/components/Select';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import {
  type ApplicationBillingPrice,
  CreateApplicationRegistrationBillingPriceDocument,
  DeleteApplicationRegistrationBillingPriceDocument,
  UpdateApplicationRegistrationBillingPriceDocument,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

const StyledPriceFields = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
`;

const DELETE_PRICE_DIALOG_ID = 'delete-application-registration-price-dialog';

type SettingsApplicationRegistrationPriceFormProps = {
  applicationRegistrationId: string;
  applicationRegistrationName: string;
  billingPrice?: Pick<
    ApplicationBillingPrice,
    'universalIdentifier' | 'label' | 'amountCents' | 'per' | 'freeQuantity'
  >;
};

export const SettingsApplicationRegistrationPriceForm = ({
  applicationRegistrationId,
  applicationRegistrationName,
  billingPrice,
}: SettingsApplicationRegistrationPriceFormProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { openDialog } = useDialog();
  const navigateSettings = useNavigateSettings();

  const [createBillingPrice, { loading: isCreating }] = useMutation(
    CreateApplicationRegistrationBillingPriceDocument,
  );
  const [updateBillingPrice, { loading: isUpdating }] = useMutation(
    UpdateApplicationRegistrationBillingPriceDocument,
  );
  const [deleteBillingPrice, { loading: isDeleting }] = useMutation(
    DeleteApplicationRegistrationBillingPriceDocument,
  );
  const isSaving = isCreating || isUpdating || isDeleting;

  const {
    control,
    handleSubmit,
    setValue,
    formState: { isDirty, isValid, isSubmitting },
  } = useForm<ApplicationRegistrationPriceFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(getApplicationRegistrationPriceFormSchema()),
    defaultValues: isDefined(billingPrice)
      ? buildApplicationRegistrationPriceFormValues(billingPrice)
      : { label: '', amount: '', per: null, freeQuantity: '' },
  });
  const billedPer = useWatch({ control, name: 'per' });

  const navigateToConfigTab = () =>
    navigateSettings(
      SettingsPath.ApplicationRegistrationDetail,
      { applicationRegistrationId },
      undefined,
      undefined,
      APPLICATION_REGISTRATION_CONFIG_TAB_ID,
    );

  const savePrice = handleSubmit(async (priceFormValues) => {
    const billingPriceInput = {
      applicationRegistrationId,
      ...buildApplicationBillingPriceInput(priceFormValues),
    };

    try {
      if (isDefined(billingPrice)) {
        await updateBillingPrice({
          variables: {
            input: {
              ...billingPriceInput,
              universalIdentifier: billingPrice.universalIdentifier,
            },
          },
        });
      } else {
        await createBillingPrice({ variables: { input: billingPriceInput } });
      }
      enqueueToast({ status: 'success', children: t`Price saved` });
      navigateToConfigTab();
    } catch {
      enqueueToast({ status: 'error', children: t`Error saving price` });
    }
  });

  const deletePrice = async () => {
    if (!isDefined(billingPrice)) {
      return;
    }

    try {
      await deleteBillingPrice({
        variables: {
          input: {
            applicationRegistrationId,
            universalIdentifier: billingPrice.universalIdentifier,
          },
        },
      });
      enqueueToast({ status: 'success', children: t`Price deleted` });
    } catch {
      enqueueToast({ status: 'error', children: t`Error deleting price` });
    }
  };

  const title = billingPrice?.label ?? t`New price`;

  return (
    <>
      <SettingsPageLayout
        title={title}
        links={[
          {
            children: t`Workspace`,
            href: getSettingsPath(SettingsPath.General),
          },
          {
            children: t(SETTINGS_DEVELOPERS_PAGE.label),
            href: getSettingsPath(
              SettingsPath.Developers,
              undefined,
              undefined,
              SETTINGS_DEVELOPERS_TABS.TABS_IDS.APPS,
            ),
          },
          {
            children: applicationRegistrationName,
            href: getSettingsPath(
              SettingsPath.ApplicationRegistrationDetail,
              { applicationRegistrationId },
              undefined,
              APPLICATION_REGISTRATION_CONFIG_TAB_ID,
            ),
          },
          { children: title },
        ]}
        actionButton={
          <SaveAndCancelButtons
            onSave={savePrice}
            onCancel={navigateToConfigTab}
            isSaveDisabled={!isDirty || !isValid || isSaving}
            isCancelDisabled={isSaving}
            isLoading={isSubmitting}
          />
        }
      >
        <SettingsPageContainer>
          <Section.Root>
            <Section.Header
              title={t`Price`}
              description={t`What a workspace sees and pays for when it installs the application`}
            />
            <StyledPriceFields>
              <Controller
                name="label"
                control={control}
                render={({
                  field: { value, onChange, onBlur },
                  fieldState: { error },
                }) => (
                  <SettingsTextInput
                    instanceId="application-registration-price-label"
                    label={t`Label`}
                    placeholder={t`Per member`}
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                    error={error?.message}
                    fullWidth
                  />
                )}
              />
              <Controller
                name="per"
                control={control}
                render={({ field: { value, onChange } }) => (
                  <Select
                    dropdownId="application-registration-price-unit"
                    label={t`Billed per`}
                    options={getApplicationBillingPriceUnitOptions()}
                    value={value}
                    onChange={(unit) => {
                      onChange(unit);

                      // The hidden field would otherwise keep blocking the save with an error nobody sees
                      if (!isDefined(unit)) {
                        setValue('freeQuantity', '', { shouldValidate: true });
                      }
                    }}
                    fullWidth
                  />
                )}
              />
            </StyledPriceFields>
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={t`Terms`}
              description={t`Monthly amount for new installations, and the units a workspace is not billed for`}
            />
            <StyledPriceFields>
              <Controller
                name="amount"
                control={control}
                render={({
                  field: { value, onChange, onBlur },
                  fieldState: { error },
                }) => (
                  <SettingsTextInput
                    instanceId="application-registration-price-amount"
                    label={t`Amount`}
                    leftAdornment="$"
                    placeholder="10"
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                    error={error?.message}
                    fullWidth
                  />
                )}
              />
              {isDefined(billedPer) && (
                <Controller
                  name="freeQuantity"
                  control={control}
                  render={({
                    field: { value, onChange, onBlur },
                    fieldState: { error },
                  }) => (
                    <SettingsTextInput
                      instanceId="application-registration-price-free-quantity"
                      label={getApplicationBillingPriceFreeQuantityLabel(
                        billedPer,
                      )}
                      placeholder="0"
                      value={value}
                      onChange={onChange}
                      onBlur={onBlur}
                      error={error?.message}
                      fullWidth
                    />
                  )}
                />
              )}
            </StyledPriceFields>
          </Section.Root>
          {isDefined(billingPrice) && (
            <Section.Root>
              <Section.Header
                title={t`Danger zone`}
                description={t`Delete this price`}
              />
              <Button
                startIcon={<IconTrash />}
                onClick={() => openDialog(DELETE_PRICE_DIALOG_ID)}
                variant="outline"
                color="danger"
                disabled={isSaving}
              >{t`Delete`}</Button>
            </Section.Root>
          )}
        </SettingsPageContainer>
      </SettingsPageLayout>
      <ConfirmationDialog
        dialogId={DELETE_PRICE_DIALOG_ID}
        title={t`Delete price`}
        subtitle={t`New installations will no longer pay this price. Existing installations keep the price they accepted.`}
        onConfirmClick={deletePrice}
        loading={isSaving}
        confirmButtonText={t`Delete`}
        shouldWaitForConfirmBeforeClosing
      />
    </>
  );
};
