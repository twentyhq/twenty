export type ConditionalAvailabilityCurrentUserContext = {
  featureFlags: Record<string, boolean>;
  permissionFlags: Record<string, boolean>;
  currentRole: {
    universalIdentifier: string | null;
    readableObjectUniversalIdentifiers: string[];
    updatableObjectUniversalIdentifiers: string[];
  };
  currentWorkspaceMember: { id: string | null };
};
