import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconLock } from 'twenty-ui/icon';

import { SidePanelCoreAgentReadOnlyBanner } from '@/object-core/agents/components/SidePanelCoreAgentReadOnlyBanner';
import { SidePanelCoreAgentRoleLayout } from '@/object-core/agents/components/SidePanelCoreAgentRoleLayout';
import { SidePanelCoreAgentSearchInput } from '@/object-core/agents/components/SidePanelCoreAgentSearchInput';
import { SidePanelCoreAgentRecordAccessSection } from '@/object-core/agents/components/SidePanelCoreAgentRecordAccessSection';
import { useCoreAgentSidePanelRole } from '@/object-core/agents/hooks/useCoreAgentSidePanelRole';
import { getCoreAgentRecordAccessItemId } from '@/object-core/agents/utils/getCoreAgentRecordAccessItemId';
import { getRoleWithCoreAgentOperation } from '@/object-core/agents/utils/getRoleWithCoreAgentOperation';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { SidePanelList } from '@/side-panel/components/SidePanelList';

export const SidePanelCoreAgentDataAccessPage = () => {
  const { t } = useLingui();
  const { agent, role, updateRole, isAgentReadOnly, isReadOnly } =
    useCoreAgentSidePanelRole();
  const [search, setSearch] = useState('');
  const { objectMetadataItemsThatCanHavePermission } =
    useObjectMetadataItemsThatCanHavePermission();

  const handleOperationChange = ({
    operation,
    isEnabled,
    objectUniversalIdentifier,
  }: {
    operation: SettingsRoleObjectPermissionKey;
    isEnabled: boolean;
    objectUniversalIdentifier?: string;
  }) =>
    updateRole((currentRole) =>
      getRoleWithCoreAgentOperation({
        role: currentRole,
        operation,
        isEnabled,
        objectUniversalIdentifier,
      }),
    );

  const searchTerm = search.trim().toLowerCase();
  const isGeneralShown = !isNonEmptyString(searchTerm);
  const matchingObjectMetadataItems =
    objectMetadataItemsThatCanHavePermission.filter(({ labelPlural }) =>
      labelPlural.toLowerCase().includes(searchTerm),
    );

  const selectableItemIds = [
    ...(isGeneralShown ? [undefined] : []),
    ...matchingObjectMetadataItems.map(({ id }) => id),
  ].flatMap((objectMetadataId) =>
    SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) =>
      getCoreAgentRecordAccessItemId({ objectMetadataId, operation }),
    ),
  );

  const readOnlyMessage = isAgentReadOnly
    ? t`This agent comes from an app, so its access can't be changed here.`
    : t`This agent shares its role with other members or agents. Change its access in Settings > Roles.`;

  return (
    <SidePanelCoreAgentRoleLayout
      roleId={agent?.roleId}
      searchInput={
        <SidePanelCoreAgentSearchInput
          value={search}
          placeholder={t`Search objects`}
          onChange={setSearch}
        />
      }
    >
      <SidePanelList
        selectableItemIds={selectableItemIds}
        noResults={selectableItemIds.length === 0}
        noResultsText={t`No objects match your search`}
      >
        {isDefined(role) && isReadOnly && (
          <SidePanelCoreAgentReadOnlyBanner message={readOnlyMessage} />
        )}
        {isGeneralShown && (
          <SidePanelCoreAgentRecordAccessSection
            heading={t`General`}
            Icon={IconLock}
            role={role}
            isReadOnly={isReadOnly}
            onOperationChange={({ operation, isEnabled }) =>
              handleOperationChange({ operation, isEnabled })
            }
          />
        )}
        {matchingObjectMetadataItems.map((objectMetadataItem) => (
          <SidePanelCoreAgentRecordAccessSection
            key={objectMetadataItem.id}
            heading={objectMetadataItem.labelPlural}
            objectMetadataItem={objectMetadataItem}
            role={role}
            isReadOnly={isReadOnly}
            onOperationChange={({ operation, isEnabled }) =>
              handleOperationChange({
                operation,
                isEnabled,
                objectUniversalIdentifier:
                  objectMetadataItem.universalIdentifier,
              })
            }
          />
        ))}
      </SidePanelList>
    </SidePanelCoreAgentRoleLayout>
  );
};
