import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { buildRecordsPermissions } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getOAuthClientRecordOperations } from '@/applications/utils/getOAuthClientRecordOperations';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useCanEditApplicationAccess } from '@/settings/applications/hooks/useCanEditApplicationAccess';
import { isOAuthOnlyApplication } from '@/settings/applications/utils/isOAuthOnlyApplication';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import {
  type FindOneApplicationQuery,
  SaveOAuthClientRecordsLimitDocument,
} from '~/generated-metadata/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type OAuthClientAccessDraft = {
  applicationId: string;
  operations: SettingsRoleObjectPermissionKey[];
};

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
  const [draft, setDraft] = useState<OAuthClientAccessDraft | null>(null);

  const savedOperations = getOAuthClientRecordOperations(
    application?.oAuthClientRecordsLimit,
  );
  const operations =
    isDefined(draft) && draft.applicationId === application?.id
      ? draft.operations
      : savedOperations;

  const setOperations = (nextOperations: SettingsRoleObjectPermissionKey[]) => {
    if (isDefined(application)) {
      setDraft({ applicationId: application.id, operations: nextOperations });
    }
  };

  const saveAccess = async () => {
    if (!isDefined(application)) {
      return;
    }

    try {
      await saveOAuthClientRecordsLimit({
        variables: {
          input: {
            applicationId: application.id,
            // No screen shows the create permission: it follows edit
            ...buildRecordsPermissions((action) =>
              operations.includes(
                action === 'canCreateAllRecords'
                  ? 'canUpdateAllRecords'
                  : action,
              ),
            ),
          },
        },
      });
      setDraft(null);
      enqueueToast({ status: 'success', children: t`Access saved` });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  return {
    hasAccessTab:
      canEditApplicationAccess &&
      isDefined(application) &&
      isOAuthOnlyApplication(application),
    operations,
    setOperations,
    isDirty: !isDeeplyEqual(operations, savedOperations),
    isSaving,
    saveAccess,
    cancelAccess: () => setDraft(null),
  };
};
