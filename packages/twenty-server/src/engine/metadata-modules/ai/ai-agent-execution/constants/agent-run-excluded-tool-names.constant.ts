import { type ActionToolId } from 'src/engine/core-modules/tool-provider/constants/action-tool-label.constant';
import { RECORD_SHARING_TOOL_NAMES } from 'src/engine/permissions/record-share/constants/record-sharing-tool-names.constant';

export const AGENT_RUN_EXCLUDED_TOOL_NAMES = [
  ...([
    'search_help_center',
    'create_file_upload',
    'complete_file_upload',
  ] as const satisfies readonly ActionToolId[]),
  // Sharing checks the triggering user's permissions, not the narrower agent role
  ...Object.values(RECORD_SHARING_TOOL_NAMES),
];
