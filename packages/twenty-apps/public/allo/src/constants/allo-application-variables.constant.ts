export const ALLO_APPLICATION_VARIABLE_KEYS = {
  isNameMatchingEnabled: 'ALLO_NAME_MATCHING_ENABLED',
  contactCreationPolicy: 'ALLO_CONTACT_CREATION_POLICY',
  isContactSyncEnabled: 'ALLO_CONTACT_SYNC_ENABLED',
} as const;

export const ALLO_CONTACT_CREATION_POLICY = {
  outboundAndInbound: 'OUTBOUND_AND_INBOUND',
  outbound: 'OUTBOUND',
  none: 'NONE',
} as const;
