import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { MetadataSharePrincipalType } from 'src/engine/core-modules/metadata-share/enums/metadata-share-principal-type.enum';
import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

@Entity({ name: 'metadataShare', schema: 'core' })
@Index(
  'IDX_METADATA_SHARE_UNIQUE',
  ['workspaceId', 'metadataName', 'metadataId', 'principalType', 'principalId'],
  { unique: true },
)
export class MetadataShareEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  metadataName: string;

  @Column({ type: 'uuid' })
  metadataId: string;

  @Column({ type: 'varchar' })
  principalType: MetadataSharePrincipalType;

  @Column({ type: 'uuid' })
  principalId: string;

  @Column({ type: 'uuid' })
  createdByUserWorkspaceId: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
