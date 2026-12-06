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
  'IDX_METADATA_SHARE_ENTITY_PRINCIPAL_UNIQUE',
  ['workspaceId', 'metadataName', 'entityId', 'principalType', 'principalId'],
  { unique: true },
)
export class MetadataShareEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  metadataName: string;

  @Column({ type: 'uuid' })
  entityId: string;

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
