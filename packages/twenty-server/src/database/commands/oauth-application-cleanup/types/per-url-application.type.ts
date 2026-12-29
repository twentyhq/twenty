import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';

export type PerUrlApplication = Pick<
  ApplicationEntity,
  'id' | 'name' | 'workspaceId' | 'createdAt'
>;
