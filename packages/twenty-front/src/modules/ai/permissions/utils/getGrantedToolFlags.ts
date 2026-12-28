import { type RolePermissionGrants } from 'twenty-shared/application';

export const getGrantedToolFlags = ({
  grants,
  toolFlagUniversalIdentifiers,
}: {
  grants: Pick<
    RolePermissionGrants,
    'canAccessAllTools' | 'permissionFlagUniversalIdentifiers'
  >;
  toolFlagUniversalIdentifiers: string[];
}): string[] => {
  if (grants.canAccessAllTools === true) {
    return toolFlagUniversalIdentifiers;
  }

  return (grants.permissionFlagUniversalIdentifiers ?? []).filter(
    (universalIdentifier) =>
      toolFlagUniversalIdentifiers.includes(universalIdentifier),
  );
};
