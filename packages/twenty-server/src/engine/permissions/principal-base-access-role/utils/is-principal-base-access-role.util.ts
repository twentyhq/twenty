import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { PRINCIPAL_BASE_ACCESS_ROLE_LABEL_PREFIX } from 'src/engine/permissions/internal/principal-base-access-role/constants/principal-base-access-role.constant';

export const isPrincipalBaseAccessRole = (
  flatRole: Pick<FlatRole, 'isSystemSideEffect' | 'label'>,
): boolean =>
  flatRole.isSystemSideEffect &&
  flatRole.label.startsWith(PRINCIPAL_BASE_ACCESS_ROLE_LABEL_PREFIX);
