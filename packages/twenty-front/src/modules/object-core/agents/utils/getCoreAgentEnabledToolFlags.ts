import { type RoleManifest } from 'twenty-shared/application';

export const getCoreAgentEnabledToolFlags = ({
  role,
  toolFlagUniversalIdentifiers,
}: {
  role:
    | Pick<
        RoleManifest,
        'canAccessAllTools' | 'permissionFlagUniversalIdentifiers'
      >
    | undefined;
  toolFlagUniversalIdentifiers: string[];
}): string[] => {
  if (role?.canAccessAllTools === true) {
    return toolFlagUniversalIdentifiers;
  }

  return (role?.permissionFlagUniversalIdentifiers ?? []).filter(
    (universalIdentifier) =>
      toolFlagUniversalIdentifiers.includes(universalIdentifier),
  );
};
