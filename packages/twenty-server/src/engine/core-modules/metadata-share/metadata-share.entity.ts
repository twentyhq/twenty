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

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

@Entity({ name: 'metadataShare', schema: 'core' })
@Index(
  'IDX_METADATA_SHARE_UNIQUE',
  ['workspaceId', 'metadataName', 'metadataId', 'sharedToUserWorkspaceId'],
  { unique: true },
)
export class MetadataShareEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  metadataName: string;

  @Column({ type: 'uuid' })
  metadataId: string;

  @Index('IDX_METADATA_SHARE_SHARED_TO_USER_WORKSPACE_ID')
  @Column({ type: 'uuid' })
  sharedToUserWorkspaceId: string;

  @ManyToOne(() => UserWorkspaceEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'sharedToUserWorkspaceId',
    foreignKeyConstraintName: 'FK_METADATA_SHARE_SHARED_TO_USER_WORKSPACE_ID',
  })
  sharedToUserWorkspace: Relation<UserWorkspaceEntity>;

  @Column({ type: 'uuid' })
  createdByUserWorkspaceId: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
