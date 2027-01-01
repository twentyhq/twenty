import { type ApplicationPermissionGrant } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type SaveRoleApplicationInput } from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleInputNameResolver } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-name-resolver.util';
import { type RoleInputProblems } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-problems.util';

export const applyApplicationInputs = ({
  applicationInputs,
  storedApplications,
  canAccessAllApplications,
  nameResolver,
  problems,
}: {
  applicationInputs: SaveRoleApplicationInput[];
  storedApplications: ApplicationPermissionGrant[];
  canAccessAllApplications: boolean;
  nameResolver: Pick<RoleInputNameResolver, 'findApplication'>;
  problems: Pick<RoleInputProblems, 'reportRepeated'>;
}): ApplicationPermissionGrant[] => {
  const applicationByIdentifier = new Map(
    storedApplications.map((applicationPermission) => [
      applicationPermission.applicationUniversalIdentifier,
      applicationPermission,
    ]),
  );

  applicationInputs.forEach((application, index) => {
    const applicationUniversalIdentifier = nameResolver.findApplication({
      path: `applications[${index}].applicationName`,
      name: application.applicationName,
    })?.universalIdentifier;

    if (!isDefined(applicationUniversalIdentifier)) {
      return;
    }

    if (application.canAccessApplication === null) {
      applicationByIdentifier.delete(applicationUniversalIdentifier);

      return;
    }

    const stored = applicationByIdentifier.get(applicationUniversalIdentifier);
    const canAccessApplication =
      application.canAccessApplication ??
      stored?.canAccessApplication ??
      canAccessAllApplications;

    applicationByIdentifier.set(applicationUniversalIdentifier, {
      applicationUniversalIdentifier,
      canAccessApplication,
      canAccessAllPermissionFlags:
        application.canAccessAllPermissionFlags ??
        (stored?.canAccessApplication === canAccessApplication
          ? stored.canAccessAllPermissionFlags
          : canAccessApplication),
    });
  });
  problems.reportRepeated({
    path: 'applications',
    names: applicationInputs.map(({ applicationName }) => applicationName),
  });

  return [...applicationByIdentifier.values()];
};
