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
import { DROP_VIEW_DELETED_AT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-66/drop-view-deleted-at-upgrade-command-name.constant';
import { WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  AggregateOperations,
  type SerializedRelation,
  type ViewFieldRelationScope,
} from 'twenty-shared/types';

import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { ADD_VIEW_FIELD_IS_CANONICAL_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-59/add-view-field-is-canonical-upgrade-command-name.constant';
import { ADD_IS_SYSTEM_SIDE_EFFECT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-15/is-system-side-effect-upgrade-command-name.constant';
import { ADD_VIEW_FIELD_RELATION_TARGET_FIELD_METADATA_ID_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-59/add-view-field-relation-target-field-metadata-id-upgrade-command-name.constant';
import { ADD_VIEW_FIELD_RELATION_SCOPE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-63/add-view-field-relation-scope-upgrade-command-name.constant';
import { ADD_VIEW_FIELD_LABEL_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-63/add-view-field-label-upgrade-command-name.constant';
import { ADD_CONDITIONAL_AVAILABILITY_TO_VIEW_FIELD_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-71/add-conditional-availability-to-view-field-upgrade-command-name.constant';
import { ViewFieldGroupEntity } from 'src/engine/metadata-modules/view-field-group/entities/view-field-group.entity';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';
import { type JsonbProperty } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/jsonb-property.type';

export type ViewFieldOverrides = {
  isActive?: boolean;
  isVisible?: boolean;
  size?: number;
  position?: number;
  aggregateOperation?: AggregateOperations | null;
  viewFieldGroupId?: SerializedRelation | null;
  label?: string | null;
  conditionalAvailability?: ConditionalEvaluationNode | null;
};

@Entity({ name: 'viewField', schema: 'core' })
@Index('IDX_VIEW_FIELD_APPLICATION_ID', ['applicationId'])
@Index('IDX_VIEW_FIELD_WORKSPACE_ID_VIEW_ID', ['workspaceId', 'viewId'])
@Index('IDX_VIEW_FIELD_VIEW_ID', ['viewId'])
@Index('IDX_VIEW_FIELD_FIELD_METADATA_ID', ['fieldMetadataId'])
@Index('IDX_VIEW_FIELD_VIEW_FIELD_GROUP_ID', ['viewFieldGroupId'])
@Index(
  'IDX_VIEW_FIELD_RELATION_TARGET_FIELD_METADATA_ID',
  ['relationTargetFieldMetadataId'],
  { where: '"relationTargetFieldMetadataId" IS NOT NULL' },
)
@Index(
  'IDX_VIEW_FIELD_FIELD_METADATA_ID_VIEW_ID_UNIQUE',
  ['fieldMetadataId', 'viewId'],
  {
    unique: true,
    where: '"isCanonical" = true',
  },
)
export class ViewFieldEntity
  extends OverridableEntity<ViewFieldOverrides>
  implements Required<ViewFieldEntity>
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

  @Column({ nullable: false, default: true })
  isVisible: boolean;

  @Column({ nullable: false, type: 'int', default: 0 })
  size: number;

  @Column({ nullable: false, type: 'double precision', default: 0 })
  position: number;

  @Column({
    type: 'enum',
    enum: Object.values(AggregateOperations),
    nullable: true,
    default: null,
  })
  aggregateOperation: AggregateOperations | null;

  @Column({ nullable: false, type: 'uuid' })
  viewId: string;

  @Column({ nullable: true, type: 'uuid' })
  viewFieldGroupId: string | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_IS_SYSTEM_SIDE_EFFECT_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: false, type: 'boolean' })
  isSystemSideEffect: boolean;

  // The field's own column; extra columns on the same field are non-canonical
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_VIEW_FIELD_IS_CANONICAL_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: true, type: 'boolean' })
  isCanonical: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_VIEW_FIELD_RELATION_TARGET_FIELD_METADATA_ID_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid', default: null })
  relationTargetFieldMetadataId: string | null;

  @ManyToOne(() => FieldMetadataEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'relationTargetFieldMetadataId' })
  relationTargetFieldMetadata: Relation<FieldMetadataEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_VIEW_FIELD_RELATION_SCOPE_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'jsonb', default: null })
  relationScope: JsonbProperty<ViewFieldRelationScope> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_VIEW_FIELD_LABEL_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'text', default: null })
  label: string | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_CONDITIONAL_AVAILABILITY_TO_VIEW_FIELD_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'jsonb', nullable: true })
  conditionalAvailability: JsonbProperty<ConditionalEvaluationNode | null>;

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

  @ManyToOne(() => ViewEntity, (view) => view.viewFields, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'viewId' })
  view: Relation<ViewEntity>;

  @ManyToOne(
    () => ViewFieldGroupEntity,
    (viewFieldGroup) => viewFieldGroup.viewFields,
    {
      onDelete: 'SET NULL',
      nullable: true,
    },
  )
  @JoinColumn({ name: 'viewFieldGroupId' })
  viewFieldGroup: Relation<ViewFieldGroupEntity> | null;
}
