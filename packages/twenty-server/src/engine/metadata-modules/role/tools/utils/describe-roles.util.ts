import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export const describeRoles = (
  flatRoles: Pick<FlatRole, 'id' | 'label'>[],
): string => flatRoles.map(({ id, label }) => `"${label}" (${id})`).join(', ');
