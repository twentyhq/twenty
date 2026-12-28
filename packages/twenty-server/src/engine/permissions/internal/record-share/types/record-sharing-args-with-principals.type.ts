/* @license Enterprise */

import { type RecordSharingArgs } from 'src/engine/permissions/internal/record-share/types/record-sharing-args.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';

export type RecordSharingArgsWithPrincipals = RecordSharingArgs & {
  principals: PermissionsPrincipalsWithRolesContext | undefined;
};
