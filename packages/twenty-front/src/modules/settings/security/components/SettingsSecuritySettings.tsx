import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { authProvidersState } from '@/client-config/states/authProvidersState';
import { isClickHouseConfiguredState } from '@/client-config/states/isClickHouseConfiguredState';
import { isMultiWorkspaceEnabledState } from '@/client-config/states/isMultiWorkspaceEnabledState';
import { useBillingEntitlementPlanLabel } from '@/settings/billing/hooks/useBillingEntitlementPlanLabel';
import { SettingsEnterpriseFeatureGateCard } from '@/settings/components/SettingsEnterpriseFeatureGateCard';
import { SettingsOptionCardContentButton } from '@/settings/components/SettingsOptions/SettingsOptionCardContentButton';
import { SettingsOptionCardContentCounter } from '@/settings/components/SettingsOptions/SettingsOptionCardContentCounter';
import { SettingsRoleDefaultRole } from '@/settings/roles/components/SettingsRolesDefaultRole';
import { SettingsRolesQueryEffect } from '@/settings/roles/components/SettingsRolesQueryEffect';
import { useSettingsAllRoles } from '@/settings/roles/hooks/useSettingsAllRoles';
import { SettingsSecurityApplicationInstallPolicy } from '@/settings/security/components/SettingsSecurityApplicationInstallPolicy';
import { SettingsSecurityAuthBypassOptionsList } from '@/settings/security/components/SettingsSecurityAuthBypassOptionsList';
import { SettingsSecurityAuthProvidersOptionsList } from '@/settings/security/components/SettingsSecurityAuthProvidersOptionsList';
import { SettingsSecurityEditableProfileFields } from '@/settings/security/components/SettingsSecurityEditableProfileFields';
import { SettingsSecurityIframeMediaPermissions } from '@/settings/security/components/SettingsSecurityIframeMediaPermissions';
import { SettingsSecurityIframeOrigins } from '@/settings/security/components/SettingsSecurityIframeOrigins';
import { SettingsSsoIdentitiesProvidersListCard } from '@/settings/security/components/sso/SettingsSsoIdentitiesProvidersListCard';
import { ssoIdentitiesProvidersState } from '@/settings/security/states/ssoIdentitiesProvidersState';
import { ImpersonationSwitch } from '@/settings/workspace/components/ImpersonationSwitch';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useMutation } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { IconClockHour8, IconHistory, IconTrash } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import { useDebouncedCallback } from 'use-debounce';
import { EVENT_LOG_RETENTION } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import {
  BillingEntitlementKey,
  UpdateWorkspaceDocument,
} from '~/generated-metadata/graphql';
import { OrganizationAdornment } from '@/settings/enterprise/components/OrganizationAdornment';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SETTINGS_GENERAL_PAGE } from '@/settings/workspace/constants/SettingsGeneralPage';
import { SETTINGS_GENERAL_SECTION_IDS } from '@/settings/workspace/constants/SettingsGeneralSectionIds';
import { SETTINGS_GENERAL_TABS } from '@/settings/workspace/constants/SettingsGeneralTabs';
import { checkIfBillingEntitlementIsEnabledOnWorkspace } from '@/workspace/utils/checkIfBillingEntitlementIsEnabledOnWorkspace';

const StyledContainer = styled.div`
  width: 100%;
`;

const StyledMainContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
  min-height: 200px;
`;

const StyledSectionContainer = styled.div`
  flex-shrink: 0;
`;

const SECURITY_SECTIONS =
  SETTINGS_GENERAL_PAGE.tabs[SETTINGS_GENERAL_TABS.TABS_IDS.SECURITY].sections;

export const SettingsSecuritySettings = () => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const ssoPlanLabel = useBillingEntitlementPlanLabel(
    BillingEntitlementKey.SSO,
  );

  const isMultiWorkspaceEnabled = useAtomStateValue(
    isMultiWorkspaceEnabledState,
  );
  const isAiDataPolicyEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_DATA_POLICY_ENABLED,
  );
  const isClickHouseConfigured = useAtomStateValue(isClickHouseConfiguredState);
  const authProviders = useAtomStateValue(authProvidersState);
  const ssoIdentitiesProviders = useAtomStateValue(ssoIdentitiesProvidersState);
  const [currentWorkspace, setCurrentWorkspace] = useAtomState(
    currentWorkspaceState,
  );
  const [updateWorkspace] = useMutation(UpdateWorkspaceDocument);

  const saveTrashRetention = useDebouncedCallback(async (value: number) => {
    try {
      await updateWorkspace({
        variables: {
          input: {
            trashRetentionDays: value,
          },
        },
      });
    } catch (err) {
      enqueueToast(getToastOptionsFromError({ error: err }));
    }
  }, 500);

  const saveEventLogRetention = useDebouncedCallback(async (value: number) => {
    try {
      await updateWorkspace({
        variables: {
          input: {
            eventLogRetentionDays: value,
          },
        },
      });
    } catch (err) {
      enqueueToast(getToastOptionsFromError({ error: err }));
    }
  }, 500);

  const handleTrashRetentionDaysChange = (value: number) => {
    if (!currentWorkspace) {
      return;
    }

    if (value === currentWorkspace.trashRetentionDays) {
      return;
    }

    setCurrentWorkspace({
      ...currentWorkspace,
      trashRetentionDays: value,
    });

    saveTrashRetention(value);
  };

  const handleEventLogRetentionDaysChange = (value: number) => {
    if (!currentWorkspace) {
      return;
    }

    if (value === currentWorkspace.eventLogRetentionDays) {
      return;
    }

    setCurrentWorkspace({
      ...currentWorkspace,
      eventLogRetentionDays: value,
    });

    saveEventLogRetention(value);
  };

  const roles = useSettingsAllRoles();

  const hasSsoIdentityProviders = ssoIdentitiesProviders.length > 0;
  const hasDirectAuthEnabled =
    currentWorkspace?.isGoogleAuthEnabled ||
    currentWorkspace?.isMicrosoftAuthEnabled ||
    currentWorkspace?.isPasswordAuthEnabled;
  const hasBypassProviderAvailable =
    authProviders?.google ||
    authProviders?.microsoft ||
    authProviders?.password;
  const shouldShowBypassSection =
    hasSsoIdentityProviders &&
    !hasDirectAuthEnabled &&
    hasBypassProviderAvailable;

  const hasAuditLogsEntitlement = checkIfBillingEntitlementIsEnabledOnWorkspace(
    BillingEntitlementKey.AUDIT_LOGS,
    currentWorkspace,
  );
  const isEventLogsEnabled = hasAuditLogsEntitlement && isClickHouseConfigured;
  const minEventLogRetentionInDays = EVENT_LOG_RETENTION.minInDays;
  const maxEventLogRetentionInDays = EVENT_LOG_RETENTION.maxInDays;
  const proPlanEventLogRetentionInHours = EVENT_LOG_RETENTION.proPlanInHours;
  const hasSsoEntitlement = currentWorkspace?.billingEntitlements?.some(
    (entitlement) =>
      entitlement.key === BillingEntitlementKey.SSO && entitlement.value,
  );

  return (
    <>
      <SettingsRolesQueryEffect />
      <StyledMainContent>
        <StyledSectionContainer>
          <SettingsSectionAnchor sectionId={SETTINGS_GENERAL_SECTION_IDS.SSO}>
            <Section.Root>
              <Section.Header
                title={t(
                  SECURITY_SECTIONS[SETTINGS_GENERAL_SECTION_IDS.SSO].label,
                )}
                description={t`Configure an SSO connection`}
                actions={
                  <OrganizationAdornment
                    entitlementKey={BillingEntitlementKey.SSO}
                  />
                }
              />
              {hasSsoEntitlement ? (
                <SettingsSsoIdentitiesProvidersListCard />
              ) : (
                <SettingsEnterpriseFeatureGateCard
                  entitlementKey={BillingEntitlementKey.SSO}
                  description={t`Upgrade to ${ssoPlanLabel} to configure SSO.`}
                />
              )}
            </Section.Root>
          </SettingsSectionAnchor>
        </StyledSectionContainer>

        <SettingsSectionAnchor
          sectionId={SETTINGS_GENERAL_SECTION_IDS.AUTHENTICATION}
        >
          <Section.Root>
            <StyledContainer>
              <Section.Header
                title={t(
                  SECURITY_SECTIONS[SETTINGS_GENERAL_SECTION_IDS.AUTHENTICATION]
                    .label,
                )}
                description={t`Customize your workspace security`}
              />
              <SettingsSecurityAuthProvidersOptionsList />
            </StyledContainer>
          </Section.Root>
        </SettingsSectionAnchor>
        <SettingsSectionAnchor
          sectionId={SETTINGS_GENERAL_SECTION_IDS.AUDIT_LOGS}
        >
          <Section.Root>
            <Section.Header
              title={t(
                SECURITY_SECTIONS[SETTINGS_GENERAL_SECTION_IDS.AUDIT_LOGS]
                  .label,
              )}
              description={t`Configure how long audit logs are retained`}
              actions={
                <OrganizationAdornment
                  entitlementKey={BillingEntitlementKey.AUDIT_LOGS}
                />
              }
            />
            {hasAuditLogsEntitlement ? (
              <Card.Root>
                {isEventLogsEnabled ? (
                  <SettingsOptionCardContentCounter
                    Icon={IconClockHour8}
                    title={t`Log retention`}
                    description={t`Number of days to retain logs (${minEventLogRetentionInDays}-${maxEventLogRetentionInDays} days)`}
                    value={
                      currentWorkspace?.eventLogRetentionDays ??
                      EVENT_LOG_RETENTION.defaultInDays
                    }
                    onChange={handleEventLogRetentionDaysChange}
                    minValue={minEventLogRetentionInDays}
                    maxValue={maxEventLogRetentionInDays}
                    showButtons={false}
                  />
                ) : (
                  <SettingsOptionCardContentButton
                    Icon={IconHistory}
                    title={t`Audit Logs`}
                    description={t`ClickHouse is required for audit logs. Contact your administrator.`}
                  />
                )}
              </Card.Root>
            ) : (
              <SettingsEnterpriseFeatureGateCard
                entitlementKey={BillingEntitlementKey.AUDIT_LOGS}
                description={t`Logs are kept ${proPlanEventLogRetentionInHours} hours on your plan. Upgrade to customize retention.`}
              />
            )}
          </Section.Root>
        </SettingsSectionAnchor>
        <SettingsSectionAnchor
          sectionId={SETTINGS_GENERAL_SECTION_IDS.EMBEDDING}
        >
          <SettingsSecurityIframeOrigins />
        </SettingsSectionAnchor>
        <SettingsSectionAnchor
          sectionId={SETTINGS_GENERAL_SECTION_IDS.IFRAME_MEDIA_PERMISSIONS}
        >
          <SettingsSecurityIframeMediaPermissions />
        </SettingsSectionAnchor>
        {shouldShowBypassSection && (
          <Section.Root>
            <StyledContainer>
              <Section.Header
                title={t`SSO Bypass`}
                description={t`Configure fallback login methods for users with SSO bypass permissions`}
              />
              <SettingsSecurityAuthBypassOptionsList />
            </StyledContainer>
          </Section.Root>
        )}
        {isMultiWorkspaceEnabled && !isAiDataPolicyEnabled && (
          <Section.Root>
            <Section.Header
              title={t`Support`}
              description={t`Manage support access settings`}
            />
            <Card.Root>
              <ImpersonationSwitch />
            </Card.Root>
          </Section.Root>
        )}
        <SettingsSectionAnchor
          sectionId={SETTINGS_GENERAL_SECTION_IDS.SECURITY_OTHER}
        >
          <Section.Root>
            <Section.Header
              title={t(
                SECURITY_SECTIONS[SETTINGS_GENERAL_SECTION_IDS.SECURITY_OTHER]
                  .label,
              )}
              description={t`Other security settings`}
            />
            <Card.Root>
              <SettingsRoleDefaultRole roles={roles} divider />
              <SettingsSecurityEditableProfileFields divider />
              <SettingsSecurityApplicationInstallPolicy divider />
              <SettingsOptionCardContentCounter
                Icon={IconTrash}
                title={t`Erasure of soft-deleted records`}
                description={t`Permanent deletion. Enter the number of days.`}
                value={currentWorkspace?.trashRetentionDays ?? 14}
                onChange={handleTrashRetentionDaysChange}
                minValue={0}
                showButtons={false}
              />
            </Card.Root>
          </Section.Root>
        </SettingsSectionAnchor>
      </StyledMainContent>
    </>
  );
};
