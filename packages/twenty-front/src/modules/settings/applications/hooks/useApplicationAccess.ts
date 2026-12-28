import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSaveDraftRoleToDB } from '@/settings/roles/role/hooks/useSaveDraftRoleToDB';
import { isDraftRoleDirty } from '@/settings/roles/role/utils/isDraftRoleDirty';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { settingsInitialDraftRoleFamilyState } from '@/settings/roles/states/settingsInitialDraftRoleFamilyState';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import {
  ApplicationRegistrationSourceType,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const useApplicationAccess = ({
  grantRoleId,
  sourceType,
}: {
  grantRoleId: string | null | undefined;
  sourceType: ApplicationRegistrationSourceType | null | undefined;
}) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const canManageApplications = useHasPermissionFlag(
    PermissionFlagType.APPLICATIONS,
  );
  const canManageRoles = useHasPermissionFlag(PermissionFlagType.ROLES);

  const roleId = grantRoleId ?? '';

  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsInitialDraftRole = useSetAtomFamilyState(
    settingsInitialDraftRoleFamilyState,
    roleId,
  );
  const settingsPersistedRole = useAtomFamilyStateValue(
    settingsPersistedRoleFamilyState,
    roleId,
  );

  const { saveDraftRoleToDB } = useSaveDraftRoleToDB({
    roleId,
    isCreateMode: false,
    draftRole: settingsDraftRole,
    newRoleTargets: {},
  });

  // LOCAL apps' grant mirrors their request on every sync, so there is nothing to extend
  const hasAccessTab =
    isDefined(grantRoleId) &&
    sourceType !== ApplicationRegistrationSourceType.LOCAL &&
    canManageApplications &&
    canManageRoles;

  const isDirty =
    hasAccessTab &&
    settingsDraftRole.universalIdentifier ===
      settingsPersistedRole?.manifest.universalIdentifier &&
    isDraftRoleDirty({
      draftRole: settingsDraftRole,
      savedRole: settingsPersistedRole.manifest,
    });

  const saveAccess = async () => {
    setIsSaving(true);

    try {
      const savedRole = await saveDraftRoleToDB();

      setSettingsInitialDraftRole(savedRole.manifest);
      setSettingsDraftRole((currentDraftRole) =>
        isDeeplyEqual(currentDraftRole, settingsDraftRole)
          ? savedRole.manifest
          : currentDraftRole,
      );
      enqueueToast({ status: 'success', children: t`Access saved` });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    } finally {
      setIsSaving(false);
    }
  };

  const cancelAccess = () => {
    if (isDefined(settingsPersistedRole)) {
      setSettingsDraftRole(settingsPersistedRole.manifest);
    }
  };

  return { hasAccessTab, isDirty, isSaving, saveAccess, cancelAccess };
};
