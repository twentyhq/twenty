import type { ApplicationRegistrationData } from '~/pages/settings/applications/tabs/types/ApplicationRegistrationData';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  FeatureFlagKey,
  FindApplicationRegistrationVariablesDocument,
  UpdateApplicationRegistrationVariableDocument,
} from '~/generated-metadata/graphql';
import {
  FindAdminApplicationRegistrationVariablesDocument,
  FindOneAdminApplicationRegistrationDocument,
  UpdateAdminApplicationRegistrationVariableDocument,
} from '~/generated-admin/graphql';
import { styled } from '@linaria/react';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type ApplicationVariableOption } from 'twenty-shared/application';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { useDebouncedCallback } from 'use-debounce';
import { SettingsApplicationVariableInput } from '@/settings/applications/components/SettingsApplicationVariableInput';
import { SettingsApplicationVariableLabelRow } from '@/settings/applications/components/SettingsApplicationVariableLabelRow';
import { shouldDisplayVariable } from '@/settings/applications/utils/shouldDisplayVariable';
import { useApolloAdminClient } from '@/settings/admin-panel/apollo/hooks/useApolloAdminClient';
import { billingState } from '@/client-config/states/billingState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { SettingsApplicationRegistrationOperationAmountsSection } from '~/pages/settings/applications/components/SettingsApplicationRegistrationOperationAmountsSection';
import { SettingsApplicationRegistrationPricingSection } from '~/pages/settings/applications/components/SettingsApplicationRegistrationPricingSection';

type ConfigVariable = {
  id: string;
  key: string;
  value?: string | null;
  type?: string | null;
  options?: ApplicationVariableOption[] | null;
  isSecret?: boolean | null;
  isFilled?: boolean | null;
};

const ConfigVariableInput = ({
  variable,
  onUpdate,
}: {
  variable: ConfigVariable;
  onUpdate: (id: string, value: string) => void;
}) => {
  const { t } = useLingui();

  const isSecretFilled =
    variable.isSecret === true && variable.isFilled === true;

  const [value, setValue] = useState(
    isSecretFilled ? '' : (variable.value ?? ''),
  );

  const onUpdateDebounced = useDebouncedCallback((newValue: string) => {
    onUpdate(variable.id, newValue);
  }, 250);

  return (
    <SettingsApplicationVariableInput
      type={variable.type}
      value={value}
      options={variable.options}
      onChange={(newValue) => {
        setValue(newValue);
        onUpdateDebounced(newValue);
      }}
      placeholder={isSecretFilled ? (variable.value ?? undefined) : t`Value`}
    />
  );
};

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

export const SettingsApplicationRegistrationConfigTab = ({
  registration,
  isAdminView,
}: {
  registration: ApplicationRegistrationData;
  isAdminView?: boolean;
}) => {
  const { t } = useLingui();
  const apolloAdminClient = useApolloAdminClient();
  const isBillingEnabled =
    useAtomStateValue(billingState)?.isBillingEnabled ?? false;
  const isRegistrationPricingEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_APPLICATION_REGISTRATION_PRICING_ENABLED,
  );

  const applicationRegistrationId = registration.id;

  const { data: workspaceVariablesData } = useQuery(
    FindApplicationRegistrationVariablesDocument,
    {
      variables: { applicationRegistrationId },
      skip: !applicationRegistrationId || isAdminView === true,
    },
  );

  const { data: adminVariablesData } = useQuery(
    FindAdminApplicationRegistrationVariablesDocument,
    {
      client: apolloAdminClient,
      variables: { applicationRegistrationId },
      skip: !applicationRegistrationId || isAdminView !== true,
    },
  );

  const [updateWorkspaceVariable] = useMutation(
    UpdateApplicationRegistrationVariableDocument,
    {
      refetchQueries: [FindApplicationRegistrationVariablesDocument],
    },
  );

  const [updateAdminVariable] = useMutation(
    UpdateAdminApplicationRegistrationVariableDocument,
    {
      client: apolloAdminClient,
      refetchQueries: [
        FindAdminApplicationRegistrationVariablesDocument,
        FindOneAdminApplicationRegistrationDocument,
      ],
    },
  );

  const variables = (
    isAdminView
      ? (adminVariablesData?.findAdminApplicationRegistrationVariables ?? [])
      : (workspaceVariablesData?.findApplicationRegistrationVariables ?? [])
  ).filter((variable) =>
    shouldDisplayVariable({
      isDeprecated: variable.isDeprecated,
      hasValue: variable.isFilled,
    }),
  );

  const handleUpdate = (id: string, value: string) => {
    if (isAdminView === true) {
      updateAdminVariable({
        variables: { input: { id, update: { value } } },
      });
    } else {
      updateWorkspaceVariable({
        variables: { input: { id, update: { value } } },
      });
    }
  };

  return (
    <>
      {isRegistrationPricingEnabled && isBillingEnabled && !isAdminView && (
        <SettingsApplicationRegistrationPricingSection
          applicationRegistrationId={applicationRegistrationId}
          billingPrices={registration.billingPrices ?? []}
        />
      )}
      {isRegistrationPricingEnabled &&
        isBillingEnabled &&
        !isAdminView &&
        isNonEmptyArray(registration.billingOperationAmounts) && (
          <SettingsApplicationRegistrationOperationAmountsSection
            applicationRegistrationId={applicationRegistrationId}
            billingOperationAmounts={registration.billingOperationAmounts}
          />
        )}
      {variables.length > 0 && (
        <Section.Root>
          <Section.Header
            title={t`Server Variables`}
            description={t`Server variables are applied to all workspace installations.`}
          />
          <StyledContainer>
            {variables.map((variable) => {
              return (
                <div key={variable.key}>
                  <SettingsApplicationVariableLabelRow
                    variableKey={variable.key}
                    isDeprecated={variable.isDeprecated}
                    description={variable.description}
                  />
                  <ConfigVariableInput
                    variable={variable as ConfigVariable}
                    onUpdate={handleUpdate}
                  />
                </div>
              );
            })}
          </StyledContainer>
        </Section.Root>
      )}
    </>
  );
};
