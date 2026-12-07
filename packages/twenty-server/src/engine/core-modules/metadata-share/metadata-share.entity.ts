import {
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

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

@Entity({ name: 'metadataShare', schema: 'core' })
@Index(
  'IDX_METADATA_SHARE_UNIQUE',
  ['workspaceId', 'metadataName', 'metadataId', 'sharedWithUserWorkspaceId'],
  { unique: true },
)
export class MetadataShareEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  metadataName: string;

  @Column({ type: 'uuid' })
  metadataId: string;

  @Index('IDX_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID')
  @Column({ type: 'uuid' })
  sharedWithUserWorkspaceId: string;

  @ManyToOne(() => UserWorkspaceEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'sharedWithUserWorkspaceId',
    foreignKeyConstraintName: 'FK_METADATA_SHARE_SHARED_WITH_USER_WORKSPACE_ID',
  })
  sharedWithUserWorkspace: Relation<UserWorkspaceEntity>;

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
