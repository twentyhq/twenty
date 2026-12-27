import { type ROLE_TARGET_TARGET_ID_PROPERTIES } from 'src/engine/metadata-modules/flat-role-target/constants/role-target-target-id-properties.constant';

export type RoleIdsByTarget = Record<
  (typeof ROLE_TARGET_TARGET_ID_PROPERTIES)[number],
  Partial<Record<string, string[]>>
>;
