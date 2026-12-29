import { type FlatEntityFrom } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';

export type FlatRoleApplication = FlatEntityFrom<RoleApplicationEntity> & {
  authorizedApplicationUniversalIdentifier: string;
};
