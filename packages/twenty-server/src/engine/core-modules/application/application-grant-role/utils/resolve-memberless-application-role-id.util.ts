import { resolveApplicationGrantRoleId } from 'src/engine/core-modules/application/application-grant-role/utils/resolve-application-grant-role-id.util';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';

// The role of an OAuth client only bounds what its members can do: acting without one, it has no rights
export const resolveMemberlessApplicationRoleId = (
  args: Parameters<typeof resolveApplicationGrantRoleId>[0],
): string | undefined =>
  isOAuthOnlyApplication(args.flatApplication)
    ? undefined
    : resolveApplicationGrantRoleId(args);
