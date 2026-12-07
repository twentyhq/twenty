import { type GrantApprovalRoleRequest } from 'test/integration/metadata/suites/application-grant-role/utils/grant-approval-role-request.type';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { type Manifest } from 'twenty-shared/application';

export const buildGrantApprovalManifest = ({
  applicationUniversalIdentifier,
  requestedRoleUniversalIdentifier,
  request,
  objects = [],
  logicFunctions = [],
  applicationOverrides = {},
}: {
  applicationUniversalIdentifier: string;
  requestedRoleUniversalIdentifier: string;
  // null declares no role, so the application has no requested role
  request: GrantApprovalRoleRequest | null;
  objects?: Manifest['objects'];
  logicFunctions?: Manifest['logicFunctions'];
  applicationOverrides?: Partial<Manifest['application']>;
}): Manifest => {
  const manifest = buildBaseManifest({
    appId: applicationUniversalIdentifier,
    roleId: requestedRoleUniversalIdentifier,
    overrides: {
      roles:
        request === null
          ? []
          : [
              {
                universalIdentifier: requestedRoleUniversalIdentifier,
                label: `Grant approval role ${applicationUniversalIdentifier}`,
                canBeAssignedToUsers: false,
                canBeAssignedToApiKeys: false,
                ...request,
              },
            ],
      objects,
      logicFunctions,
    },
  });

  return {
    ...manifest,
    application: { ...manifest.application, ...applicationOverrides },
  };
};
