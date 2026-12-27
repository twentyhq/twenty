import { getRoleWithApplicationToggled } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationToggled';
import { type AiRunScope } from 'twenty-shared/ai';

// removing drops the grant instead of denying it, like the rest of the scope
export const applyWorkflowAiAgentScopeApplicationChange = ({
  scope = {},
  applicationUniversalIdentifier,
  isGranted,
}: {
  scope: AiRunScope | undefined;
  applicationUniversalIdentifier: string;
  isGranted: boolean;
}): AiRunScope =>
  isGranted
    ? getRoleWithApplicationToggled({
        role: scope,
        application: { universalIdentifier: applicationUniversalIdentifier },
        canAccessApplication: true,
      })
    : {
        ...scope,
        applicationPermissions: scope.applicationPermissions?.filter(
          (applicationPermission) =>
            applicationPermission.applicationUniversalIdentifier !==
            applicationUniversalIdentifier,
        ),
      };
