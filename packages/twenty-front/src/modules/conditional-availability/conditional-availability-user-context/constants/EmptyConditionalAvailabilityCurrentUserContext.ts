import { type ConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/types/ConditionalAvailabilityCurrentUserContext';

export const EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT: ConditionalAvailabilityCurrentUserContext =
  {
    featureFlags: {},
    permissionFlags: {},
    currentRole: {
      universalIdentifier: null,
      readableObjectUniversalIdentifiers: [],
      updatableObjectUniversalIdentifiers: [],
    },
    currentWorkspaceMember: { id: null },
  };
