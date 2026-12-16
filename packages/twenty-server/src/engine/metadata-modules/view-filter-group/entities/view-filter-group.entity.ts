import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-73/add-overrides-to-view-children-upgrade-command-name.constant';
import { DROP_VIEW_DELETED_AT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-66/drop-view-deleted-at-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import {
  type SerializedRelation,
  ViewFilterGroupLogicalOperator,
} from 'twenty-shared/types';

import { ViewFilterEntity } from 'src/engine/metadata-modules/view-filter/entities/view-filter.entity';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';

export type ViewFilterGroupOverrides = {
  isActive?: boolean;
  parentViewFilterGroupId?: SerializedRelation | null;
  logicalOperator?: ViewFilterGroupLogicalOperator;
  positionInViewFilterGroup?: number | null;
};

@Entity({ name: 'viewFilterGroup', schema: 'core' })
@Index('IDX_VIEW_FILTER_GROUP_WORKSPACE_ID_VIEW_ID', ['workspaceId', 'viewId'])
@Index('IDX_VIEW_FILTER_GROUP_VIEW_ID', ['viewId'])
@Index('IDX_VIEW_FILTER_GROUP_PARENT_ID', ['parentViewFilterGroupId'])
export class ViewFilterGroupEntity extends OverridableEntity<ViewFilterGroupOverrides> {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true, type: 'uuid' })
  parentViewFilterGroupId?: string | null;

  @Column({
    type: 'enum',
    enum: Object.values(ViewFilterGroupLogicalOperator),
    nullable: false,
    default: ViewFilterGroupLogicalOperator.AND,
  })
  logicalOperator: ViewFilterGroupLogicalOperator;

  @Column({ nullable: true, type: 'double precision' })
  positionInViewFilterGroup: number | null;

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

  @ManyToOne(() => ViewEntity, (view) => view.viewFilterGroups, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'viewId' })
  view: Relation<ViewEntity>;

  @OneToMany(() => ViewFilterEntity, (viewFilter) => viewFilter.viewFilterGroup)
  viewFilters: Relation<ViewFilterEntity[]>;

  @ManyToOne(
    () => ViewFilterGroupEntity,
    (viewFilterGroup) => viewFilterGroup.childViewFilterGroups,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'parentViewFilterGroupId' })
  parentViewFilterGroup: Relation<ViewFilterGroupEntity> | null;

  @OneToMany(
    () => ViewFilterGroupEntity,
    (viewFilterGroup) => viewFilterGroup.parentViewFilterGroup,
  )
  childViewFilterGroups: Relation<ViewFilterGroupEntity[]>;
}

WasIntroducedInUpgrade({
  upgradeCommandName: ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME,
})(ViewFilterGroupEntity.prototype, 'overrides');
WasIntroducedInUpgrade({
  upgradeCommandName: ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME,
})(ViewFilterGroupEntity.prototype, 'isActive');
