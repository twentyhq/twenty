import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_ROLE_APPLICATION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-76/add-role-application-upgrade-command-name.constant';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { RoleEntity } from 'src/engine/metadata-modules/role/role.entity';
import { SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';

@Entity({ name: 'roleApplication', schema: 'core' })
@WasIntroducedInUpgrade({
  upgradeCommandName: ADD_ROLE_APPLICATION_UPGRADE_COMMAND_NAME,
})
@Unique('IDX_ROLE_APPLICATION_ROLE_ID_AUTHORIZED_APPLICATION_ID_UNIQUE', [
  'roleId',
  'authorizedApplicationId',
])
@Index('IDX_ROLE_APPLICATION_WORKSPACE_ID_ROLE_ID', ['workspaceId', 'roleId'])
export class RoleApplicationEntity
  extends SyncableEntity
  implements Required<RoleApplicationEntity>
{
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'uuid' })
  roleId: string;

  @ManyToOne(() => RoleEntity, (role: RoleEntity) => role.roleApplications, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'roleId' })
  role: Relation<RoleEntity>;

  // Named apart from the owner applicationId inherited from SyncableEntity
  @Column({ nullable: false, type: 'uuid' })
  authorizedApplicationId: string;

  @ManyToOne(() => ApplicationEntity, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'authorizedApplicationId' })
  authorizedApplication: Relation<ApplicationEntity>;

  @Column({ nullable: false, default: true })
  canAccessApplication: boolean;

  @Column({ nullable: false, default: true })
  canAccessAllPermissionFlags: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
