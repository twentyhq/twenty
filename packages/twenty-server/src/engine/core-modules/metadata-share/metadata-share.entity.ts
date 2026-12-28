import { RecordShareAccessLevel } from 'twenty-shared/types';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Relation,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_ROLE_TO_METADATA_SHARE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-72/add-role-to-metadata-share-upgrade-command-name.constant';
import { ADD_ACCESS_LEVEL_TO_METADATA_SHARE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-76/add-access-level-to-metadata-share-upgrade-command-name.constant';
import { CREATE_METADATA_SHARE_TABLE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-72/create-metadata-share-table-upgrade-command-name.constant';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { RoleEntity } from 'src/engine/metadata-modules/role/role.entity';
import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

@Entity({ name: 'metadataShare', schema: 'core' })
@WasIntroducedInUpgrade({
  upgradeCommandName: CREATE_METADATA_SHARE_TABLE_UPGRADE_COMMAND_NAME,
})
@Index(
  'IDX_METADATA_SHARE_USER_WORKSPACE_UNIQUE',
  ['workspaceId', 'metadataName', 'metadataId', 'sharedWithUserWorkspaceId'],
  { unique: true },
)
@Index(
  'IDX_METADATA_SHARE_ROLE_UNIQUE',
  ['workspaceId', 'metadataName', 'metadataId', 'sharedWithRoleId'],
  { unique: true },
)
@Check(
  'CHK_metadata_share_single_shared_with_principal',
  '(("sharedWithUserWorkspaceId" IS NOT NULL)::int + ("sharedWithRoleId" IS NOT NULL)::int) = 1',
)
export class MetadataShareEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  metadataName: string;

  @Column({ type: 'uuid' })
  metadataId: string;

  @Index('IDX_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID')
  @Column({ type: 'uuid', nullable: true })
  sharedWithUserWorkspaceId: string | null;

  @ManyToOne(() => UserWorkspaceEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({
    name: 'sharedWithUserWorkspaceId',
    foreignKeyConstraintName: 'FK_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID',
  })
  sharedWithUserWorkspace: Relation<UserWorkspaceEntity> | null;

  @Index('IDX_METADATA_SHARE_SHARED_WITH_ROLE_ID')
  @Column({ type: 'uuid', nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_ROLE_TO_METADATA_SHARE_UPGRADE_COMMAND_NAME,
  })
  sharedWithRoleId: string | null;

  @ManyToOne(() => RoleEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({
    name: 'sharedWithRoleId',
    foreignKeyConstraintName: 'FK_METADATA_SHARE_SHARED_WITH_ROLE_ID',
  })
  sharedWithRole: Relation<RoleEntity> | null;

  // Unset on rows read before the upgrade that adds it
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_ACCESS_LEVEL_TO_METADATA_SHARE_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'varchar', default: RecordShareAccessLevel.READ_WRITE })
  accessLevel?: RecordShareAccessLevel;

  @Index('IDX_METADATA_SHARE_APPLICATION_ID')
  @Column({ type: 'uuid' })
  applicationId: string;

  @ManyToOne(() => ApplicationEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'applicationId',
    foreignKeyConstraintName: 'FK_METADATA_SHARE_APPLICATION_ID',
  })
  application: Relation<ApplicationEntity>;

  @Column({ type: 'uuid', nullable: true })
  createdByUserWorkspaceId: string | null;

  @ManyToOne(() => UserWorkspaceEntity, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({
    name: 'createdByUserWorkspaceId',
    foreignKeyConstraintName: 'FK_METADATA_SHARE_CREATED_BY_USER_WORKSPACE',
  })
  createdBy: Relation<UserWorkspaceEntity> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
