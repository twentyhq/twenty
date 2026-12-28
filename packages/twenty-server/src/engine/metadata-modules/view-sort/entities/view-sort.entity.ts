import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-75/add-overrides-to-view-children-upgrade-command-name.constant';
import { DROP_VIEW_DELETED_AT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-66/drop-view-deleted-at-upgrade-command-name.constant';
import { WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { ADD_VIEW_SORT_RELATION_TARGET_FIELD_METADATA_ID_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-61/add-view-sort-relation-target-field-metadata-id-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import {
  type SerializedRelation,
  ViewSortDirection,
} from 'twenty-shared/types';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';

export type ViewSortOverrides = {
  isActive?: boolean;
  direction?: ViewSortDirection;
  subFieldName?: string | null;
  relationTargetFieldMetadataId?: SerializedRelation | null;
};

@Entity({ name: 'viewSort', schema: 'core' })
@Index('IDX_VIEW_SORT_WORKSPACE_ID_VIEW_ID', ['workspaceId', 'viewId'])
@Index('IDX_VIEW_SORT_VIEW_ID', ['viewId'])
@Index('IDX_VIEW_SORT_FIELD_METADATA_ID', ['fieldMetadataId'])
@Index(
  'IDX_VIEW_SORT_RELATION_TARGET_FIELD_METADATA_ID',
  ['relationTargetFieldMetadataId'],
  { where: '"relationTargetFieldMetadataId" IS NOT NULL' },
)
@Index(
  'IDX_VIEW_SORT_FIELD_METADATA_ID_VIEW_ID_UNIQUE',
  ['fieldMetadataId', 'viewId'],
  {
    unique: true,
  },
)
export class ViewSortEntity extends OverridableEntity<ViewSortOverrides> {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'uuid' })
  fieldMetadataId: string;

  @ManyToOne(() => FieldMetadataEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'fieldMetadataId' })
  fieldMetadata: Relation<FieldMetadataEntity>;

  @Column({
    nullable: false,
    type: 'enum',
    enum: Object.values(ViewSortDirection),
    default: ViewSortDirection.ASC,
  })
  direction: ViewSortDirection;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.3.0_AddSubFieldNameToViewSortEarlyFastInstanceCommand_1747234200000',
  })
  @Column({ nullable: true, type: 'varchar' })
  subFieldName?: string | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_VIEW_SORT_RELATION_TARGET_FIELD_METADATA_ID_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid', default: null })
  relationTargetFieldMetadataId: string | null;

  // Not CASCADE: syncs delete fields before updating sorts; the on-delete side effect cleans up instead
  @ManyToOne(() => FieldMetadataEntity, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'relationTargetFieldMetadataId' })
  relationTargetFieldMetadata: Relation<FieldMetadataEntity> | null;

  @Column({ nullable: false, type: 'uuid' })
  viewId: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @WasRemovedInUpgrade({
    upgradeCommandName: DROP_VIEW_DELETED_AT_UPGRADE_COMMAND_NAME,
  })
  @Column({
    nullable: true,
    type: 'timestamptz',
    select: false,
    insert: false,
    update: false,
  })
  deletedAt?: WasRemovedInUpgrade<Date> | null;

  @ManyToOne(() => ViewEntity, (view) => view.viewSorts, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'viewId' })
  view: Relation<ViewEntity>;
}

WasIntroducedInUpgrade({
  upgradeCommandName: ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME,
})(ViewSortEntity.prototype, 'overrides');
WasIntroducedInUpgrade({
  upgradeCommandName: ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME,
})(ViewSortEntity.prototype, 'isActive');
