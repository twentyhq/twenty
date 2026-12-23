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

import { ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-75/add-overrides-to-view-children-upgrade-command-name.constant';
import { DROP_VIEW_DELETED_AT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-66/drop-view-deleted-at-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';

export type ViewGroupOverrides = {
  isActive?: boolean;
  isVisible?: boolean;
  position?: number;
};

@Entity({ name: 'viewGroup', schema: 'core' })
@Index('IDX_VIEW_GROUP_APPLICATION_ID', ['applicationId'])
@Index('IDX_VIEW_GROUP_WORKSPACE_ID_VIEW_ID', ['workspaceId', 'viewId'])
@Index('IDX_VIEW_GROUP_VIEW_ID', ['viewId'])
// Deferred so one migration can swap option values across a view's groups.
@Unique('IDX_VIEW_GROUP_VIEW_ID_FIELD_VALUE_UNIQUE', ['viewId', 'fieldValue'], {
  deferrable: 'INITIALLY DEFERRED',
})
export class ViewGroupEntity
  extends OverridableEntity<ViewGroupOverrides>
  implements Required<ViewGroupEntity>
{
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, default: true })
  isVisible: boolean;

  @Column({ nullable: false, type: 'text' })
  fieldValue: string;

  @Column({ nullable: false, type: 'double precision', default: 0 })
  position: number;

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

  @ManyToOne(() => ViewEntity, (view) => view.viewGroups, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'viewId' })
  view: Relation<ViewEntity>;
}

WasIntroducedInUpgrade({
  upgradeCommandName: ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME,
})(ViewGroupEntity.prototype, 'overrides');
WasIntroducedInUpgrade({
  upgradeCommandName: ADD_OVERRIDES_TO_VIEW_CHILDREN_UPGRADE_COMMAND_NAME,
})(ViewGroupEntity.prototype, 'isActive');
