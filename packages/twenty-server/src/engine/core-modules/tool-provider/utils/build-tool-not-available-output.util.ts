import { type TwentyPermissionFlag } from 'twenty-shared/application';

import { PERMISSION_GRANT_GUIDANCE } from 'src/engine/core-modules/tool-provider/constants/permission-grant-guidance.constant';
import { describeMissingPermissionFlags } from 'src/engine/core-modules/tool-provider/utils/describe-missing-permission-flags.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const buildToolNotAvailableOutput = ({
  toolName,
  missingPermissionFlags = [],
}: {
  toolName: string;
  missingPermissionFlags?: TwentyPermissionFlag[];
}): ToolOutput => {
  if (missingPermissionFlags.length === 0) {
    return {
      success: false,
      message: `Tool "${toolName}" is not available`,
      error: `Tool "${toolName}" is not available in this context.`,
    };
  }

  const missingPermissions = describeMissingPermissionFlags(
    missingPermissionFlags,
  );

  return {
    success: false,
    message: `Tool "${toolName}" needs ${missingPermissions}`,
    error: `Tool "${toolName}" exists, but the current role lacks ${missingPermissions}. Do not retry it or look for another tool that does the same thing. Tell the user which permission is missing and what you can still do. ${PERMISSION_GRANT_GUIDANCE}.`,
  };
};
