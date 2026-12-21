// Upgrade steps can seed standard types before their object exists; drop one once every version
// before it has left TWENTY_CROSS_UPGRADE_SUPPORTED_VERSIONS
export const WORKSPACE_CREATION_ONLY_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIERS =
  [
    // callLinked, the call object arrives in 2.72
    '20202020-0d1a-4f0e-8a55-1c0a2f0a2c13',
  ];
