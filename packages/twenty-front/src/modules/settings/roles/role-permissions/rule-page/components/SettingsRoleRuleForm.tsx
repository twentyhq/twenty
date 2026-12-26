import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { NavigationButton } from '@/ui/input/components/NavigationButton';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { useRowLevelPermissionRulesInDraftRole } from '@/settings/roles/role-permissions/object-overrides/hooks/useRowLevelPermissionRulesInDraftRole';
import { SettingsRoleRuleAllowsSection } from '@/settings/roles/role-permissions/rule-page/components/SettingsRoleRuleAllowsSection';
import { SettingsRoleRuleConditionsSection } from '@/settings/roles/role-permissions/rule-conditions/components/SettingsRoleRuleConditionsSection';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { getRulePredicates } from '@/settings/roles/role-permissions/object-overrides/utils/getRulePredicates';
import { getPredicateValueString } from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsWizardStepBar } from '@/settings/components/layout/SettingsWizardStepBar';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useSettingsRoleSubPageLinks } from '@/settings/roles/hooks/useSettingsRoleSubPageLinks';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type RoleManifest } from 'twenty-shared/application';
import {
  isDefined,
  isRecordFilterValueValid,
  mapRLSOperandToRecordFilterOperand,
} from 'twenty-shared/utils';
import { IconCheck, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { useTheme } from 'twenty-ui/theme';
import { Section } from 'twenty-ui/components/layout';
import { checkIfBillingEntitlementIsEnabledOnWorkspace } from '@/workspace/utils/checkIfBillingEntitlementIsEnabledOnWorkspace';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

type SettingsRoleRuleFormProps = {
  roleId: string;
  objectMetadataId: string;
};

export const SettingsRoleRuleForm = ({
  roleId,
  objectMetadataId,
}: SettingsRoleRuleFormProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const rowLevelPermissionRuleId = searchParams.get('rowLevelPermissionRuleId');

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const settingsPersistedRole = useAtomFamilyStateValue(
    settingsPersistedRoleFamilyState,
    roleId,
  );

  const objectMetadata = useObjectMetadataItemById({
    objectId: objectMetadataId,
  });

  const isRLSBillingEntitlementEnabled =
    checkIfBillingEntitlementIsEnabledOnWorkspace(
      BillingEntitlementKey.RLS,
      currentWorkspace,
    );

  const objectMetadataItem = objectMetadata.objectMetadataItem;

  const objectLabelPlural = objectMetadataItem.labelPlural;

  const { universalIdentifier: objectUniversalIdentifier } = objectMetadataItem;

  const { deleteRule } = useRowLevelPermissionRulesInDraftRole({
    roleId,
    objectUniversalIdentifier,
  });

  const findRule = (role: RoleManifest | undefined) =>
    isDefined(role)
      ? getObjectRecordsPermissions({
          role,
          objectUniversalIdentifier,
        })?.rowLevelRecordsPermissions?.find(
          ({ universalIdentifier }) =>
            universalIdentifier === rowLevelPermissionRuleId,
        )
      : undefined;

  const rule = findRule(settingsDraftRole);
  const isRuleSaved = isDefined(findRule(settingsPersistedRole?.manifest));

  const { breadcrumbLinks, finishPath: finishButtonPath } =
    useSettingsRoleSubPageLinks({
      roleId,
      links: [
        { children: objectLabelPlural },
        {
          children: isRuleSaved
            ? t`Record-level permission`
            : t`New record-level permission`,
        },
      ],
    });

  if (!isDefined(rule)) {
    return <Navigate to={finishButtonPath} replace />;
  }

  const rulePredicates = getRulePredicates(rule);

  const hasInvalidPredicate = rulePredicates.some((predicate) => {
    if (isDefined(predicate.workspaceMemberFieldUniversalIdentifier)) {
      return false;
    }

    return !isRecordFilterValueValid({
      operand: mapRLSOperandToRecordFilterOperand(predicate.operand),
      value: getPredicateValueString(predicate.value),
    });
  });

  const isFinishDisabled = rulePredicates.length === 0 || hasInvalidPredicate;

  const handleDeleteRule = () => {
    deleteRule(rule.universalIdentifier);
    navigate(finishButtonPath);
  };

  const handleBack = () => {
    if (rulePredicates.length === 0) {
      deleteRule(rule.universalIdentifier);
    }
    navigate(finishButtonPath);
  };

  return (
    <SettingsPageLayout
      title={objectLabelPlural}
      icon={
        <ObjectMetadataIcon
          objectMetadataItem={objectMetadataItem}
          size={theme.icon.size.md}
          stroke={theme.icon.stroke.sm}
        />
      }
      links={breadcrumbLinks}
      secondaryBar={
        <SettingsWizardStepBar
          label={t`Record-level permission`}
          onBack={handleBack}
          trailing={
            <NavigationButton
              size="sm"
              to={finishButtonPath}
              disabled={isFinishDisabled}
              variant="solid"
              color="accent"
              startIcon={<IconCheck />}
            >{t`Finish`}</NavigationButton>
          }
        />
      }
    >
      <SettingsPageContainer>
        <SettingsRoleRuleConditionsSection
          objectMetadataItem={objectMetadataItem}
          roleId={roleId}
          rowLevelPermissionRuleId={rule.universalIdentifier}
          hasOrganizationPlan={isRLSBillingEntitlementEnabled}
        />
        {isRLSBillingEntitlementEnabled && (
          <SettingsRoleRuleAllowsSection
            roleId={roleId}
            objectMetadataItem={objectMetadataItem}
            rule={rule}
          />
        )}
        {isRuleSaved && (
          <Section.Root>
            <Section.Header
              title={t`Danger zone`}
              description={t`Remove this record-level permission from the role.`}
            />
            <Button
              startIcon={<IconTrash />}
              size="sm"
              variant="outline"
              color="danger"
              onClick={handleDeleteRule}
            >{t`Delete record-level permission`}</Button>
          </Section.Root>
        )}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
