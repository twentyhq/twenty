import { type RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';
import { type UniversalFlatEntityFrom } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-from.type';

export type UniversalFlatRoleApplication = Omit<
  UniversalFlatEntityFrom<RoleApplicationEntity, 'roleApplication'>,
  'authorizedApplicationId'
> & {
  authorizedApplicationUniversalIdentifier: string;
};
