import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useCanEditApplicationAccess } from '@/settings/applications/hooks/useCanEditApplicationAccess';
import { useSettingsRoleDraft } from '@/settings/roles/role/hooks/useSettingsRoleDraft';
import { ApplicationRegistrationSourceType } from '~/generated-metadata/graphql';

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
  const canEditApplicationAccess = useCanEditApplicationAccess();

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
    canEditApplicationAccess &&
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
      await saveDraftRole();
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
