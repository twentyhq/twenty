import {
  type SerializedRelation,
  ViewFilterOperand,
} from 'twenty-shared/types';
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

import { ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-73/add-overrides-to-view-children-upgrade-command-name.constant';
import { DROP_VIEW_DELETED_AT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-66/drop-view-deleted-at-upgrade-command-name.constant';
import { WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { type JsonbProperty } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/jsonb-property.type';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { ViewFilterGroupEntity } from 'src/engine/metadata-modules/view-filter-group/entities/view-filter-group.entity';
import { type ViewFilterValue } from 'src/engine/metadata-modules/view-filter/types/view-filter-value.type';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';

export type ViewFilterOverrides = {
  isActive?: boolean;
  fieldMetadataId?: SerializedRelation;
  operand?: ViewFilterOperand;
  value?: ViewFilterValue;
  viewFilterGroupId?: SerializedRelation | null;
  positionInViewFilterGroup?: number | null;
  subFieldName?: string | null;
  relationTargetFieldMetadataId?: SerializedRelation | null;
};

@Entity({ name: 'viewFilter', schema: 'core' })
@Index('IDX_VIEW_FILTER_WORKSPACE_ID_VIEW_ID', ['workspaceId', 'viewId'])
@Index('IDX_VIEW_FILTER_VIEW_ID', ['viewId'])
@Index('IDX_VIEW_FILTER_FIELD_METADATA_ID', ['fieldMetadataId'])
@Index(
  'IDX_VIEW_FILTER_RELATION_TARGET_FIELD_METADATA_ID',
  ['relationTargetFieldMetadataId'],
  { where: '"relationTargetFieldMetadataId" IS NOT NULL' },
)
export class ViewFilterEntity
  extends OverridableEntity<ViewFilterOverrides>
  implements Required<ViewFilterEntity>
{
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
    enum: Object.values(ViewFilterOperand),
    default: ViewFilterOperand.CONTAINS,
  })
  operand: ViewFilterOperand;

  @Column({ nullable: false, type: 'jsonb' })
  value: JsonbProperty<ViewFilterValue>;

  @Column({ nullable: true, type: 'uuid' })
  viewFilterGroupId: string | null;

  @Column({ nullable: true, type: 'double precision' })
  positionInViewFilterGroup: number | null;

  @Column({ nullable: true, type: 'text', default: null })
  subFieldName: string | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.6.0_AddRelationTargetFieldMetadataIdToViewFilterFastInstanceCommand_1798000005000',
  })
  @Column({ nullable: true, type: 'uuid', default: null })
  relationTargetFieldMetadataId: string | null;

  @ManyToOne(() => FieldMetadataEntity, {
    onDelete: 'CASCADE',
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
  deletedAt: WasRemovedInUpgrade<Date> | null;

  @ManyToOne(() => ViewEntity, (view) => view.viewFilters, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'viewId' })
  view: Relation<ViewEntity>;

  @ManyToOne(
    () => ViewFilterGroupEntity,
    (viewFilterGroup) => viewFilterGroup.viewFilters,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'viewFilterGroupId' })
  viewFilterGroup: Relation<ViewFilterGroupEntity> | null;
}

WasIntroducedInUpgrade({
  upgradeCommandName: ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME,
})(ViewFilterEntity.prototype, 'overrides');
WasIntroducedInUpgrade({
  upgradeCommandName: ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME,
})(ViewFilterEntity.prototype, 'isActive');
