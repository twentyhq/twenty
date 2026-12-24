import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { FORMULA_CURRENT_WORKSPACE_MEMBER_ID_PARAMETER_NAME } from 'src/engine/metadata-modules/formula-field/constants/formula-current-workspace-member-id-parameter-name.constant';

export const buildFormulaComputedColumnParameters = (
  authContext: WorkspaceAuthContext,
): Record<
  typeof FORMULA_CURRENT_WORKSPACE_MEMBER_ID_PARAMETER_NAME,
  string | null
> => ({
  [FORMULA_CURRENT_WORKSPACE_MEMBER_ID_PARAMETER_NAME]: isUserAuthContext(
    authContext,
  )
    ? authContext.workspaceMemberId
    : null,
});
