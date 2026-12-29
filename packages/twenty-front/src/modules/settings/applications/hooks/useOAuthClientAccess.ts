import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { buildRecordsPermissions } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useCanEditApplicationAccess } from '@/settings/applications/hooks/useCanEditApplicationAccess';
import { getOAuthClientLimitRoleManifest } from '@/settings/applications/utils/getOAuthClientLimitRoleManifest';
import { isOAuthOnlyApplication } from '@/settings/applications/utils/isOAuthOnlyApplication';
import { getRoleManifestToSave } from '@/settings/roles/role/utils/getRoleManifestToSave';
import { isDraftRoleDirty } from '@/settings/roles/role/utils/isDraftRoleDirty';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import {
  type FindOneApplicationQuery,
  SaveOAuthClientRecordsLimitDocument,
} from '~/generated-metadata/graphql';

export const useOAuthClientAccess = ({
  application,
}: {
  application:
    | Pick<
        FindOneApplicationQuery['findOneApplication'],
        'id' | 'applicationRegistration' | 'oAuthClientRecordsLimit'
      >
    | undefined;
}) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const canEditApplicationAccess = useCanEditApplicationAccess();
  const [saveOAuthClientRecordsLimit, { loading: isSaving }] = useMutation(
    SaveOAuthClientRecordsLimitDocument,
  );

  const applicationId = application?.id ?? '';
  const hasAccessTab =
    canEditApplicationAccess &&
    isDefined(application) &&
    isOAuthOnlyApplication(application);

  // The client has no role until it is limited, so the draft is keyed on the client itself
  const [draftRole, setDraftRole] = useAtomFamilyState(
    settingsDraftRoleFamilyState,
    applicationId,
  );
  const savedRole = getOAuthClientLimitRoleManifest({
    applicationId,
    recordsLimit: application?.oAuthClientRecordsLimit,
  });

  // The draft is only seeded from the saved limit once the tab is open
  const isDirty =
    hasAccessTab &&
    draftRole.universalIdentifier === savedRole.universalIdentifier &&
    isDraftRoleDirty({ draftRole, savedRole });

  const saveAccess = async () => {
    const { objects, ...allObjectsPermissions } =
      getRoleManifestToSave(draftRole).recordsPermissions;

    try {
      const { data } = await saveOAuthClientRecordsLimit({
        variables: {
          input: {
            applicationId,
            ...buildRecordsPermissions(
              (action) => allObjectsPermissions[action] ?? false,
            ),
            objects,
          },
        },
      });

      setDraftRole(
        getOAuthClientLimitRoleManifest({
          applicationId,
          recordsLimit:
            data?.saveOAuthClientRecordsLimit.oAuthClientRecordsLimit,
        }),
      );
      enqueueToast({ status: 'success', children: t`Access saved` });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  return {
    hasAccessTab,
    savedRole,
    isDirty,
    isSaving,
    saveAccess,
    cancelAccess: () => setDraftRole(savedRole),
  };
};
