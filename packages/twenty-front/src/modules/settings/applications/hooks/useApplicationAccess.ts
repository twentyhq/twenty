import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useCanEditApplicationGrants } from '@/settings/applications/hooks/useCanEditApplicationGrants';
import { useSettingsPersistedRoleManifest } from '@/settings/roles/hooks/useSettingsPersistedRoleManifest';
import { getRoleWithRequiredCreateAccess } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithRequiredCreateAccess';
import { useSettingsRoleDraft } from '@/settings/roles/role/hooks/useSettingsRoleDraft';
import { ApplicationRegistrationSourceType } from '~/generated-metadata/graphql';

export const useApplicationAccess = ({
  grantRoleId,
  requestedRoleId,
  sourceType,
}: {
  grantRoleId: string | null | undefined;
  requestedRoleId: string | null | undefined;
  sourceType: ApplicationRegistrationSourceType | null | undefined;
}) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const canEditApplicationGrants = useCanEditApplicationGrants();

  const requestedRoleManifest = useSettingsPersistedRoleManifest(
    requestedRoleId ?? '',
  );

  const {
    settingsDraftRole,
    settingsPersistedRole,
    isDraftDirty,
    saveDraftRole,
    resetDraftRole,
  } = useSettingsRoleDraft({
    roleId: grantRoleId ?? '',
    isCreateMode: false,
    newRoleTargets: {},
  });

  // LOCAL apps' grant mirrors their request on every sync, so there is nothing to extend
  const hasAccessTab =
    canEditApplicationGrants &&
    isDefined(grantRoleId) &&
    sourceType !== ApplicationRegistrationSourceType.LOCAL;

  // The draft is only seeded from the saved grant once the tab is open
  const isDirty =
    hasAccessTab &&
    settingsDraftRole.universalIdentifier ===
      settingsPersistedRole?.manifest.universalIdentifier &&
    isDraftDirty;

  const saveAccess = async () => {
    setIsSaving(true);

    try {
      await saveDraftRole(
        getRoleWithRequiredCreateAccess({
          role: settingsDraftRole,
          applicationGrantConstraints: {
            requestedRole: requestedRoleManifest ?? {},
            grantedRole: settingsPersistedRole?.manifest ?? {},
          },
        }),
      );
      enqueueToast({ status: 'success', children: t`Access saved` });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    hasAccessTab,
    isDirty,
    isSaving,
    saveAccess,
    cancelAccess: resetDraftRole,
  };
};
