export const AGENT_RUN_EXCLUDED_TOOL_NAMES = [
  'search_help_center',
  'create_file_upload',
  'complete_file_upload',
  // Sharing checks the triggering user's permissions, not the narrower agent role
  'get_record_sharing',
  'share_record',
  'unshare_record',
  'set_record_private',
] as const;
