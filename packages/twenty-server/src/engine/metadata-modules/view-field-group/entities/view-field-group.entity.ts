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

import { ADD_IS_COLLAPSED_BY_DEFAULT_TO_VIEW_FIELD_GROUP_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-67/add-is-collapsed-by-default-to-view-field-group-upgrade-command-name.constant';
import { DROP_VIEW_DELETED_AT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-66/drop-view-deleted-at-upgrade-command-name.constant';
import { WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { ADD_IS_SYSTEM_SIDE_EFFECT_TO_VIEW_FIELD_GROUP_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-31/add-is-system-side-effect-to-view-field-group-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { ViewFieldEntity } from 'src/engine/metadata-modules/view-field/entities/view-field.entity';
import { ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';

export type ViewFieldGroupOverrides = {
  isActive?: boolean;
  name?: string;
  position?: number;
  isVisible?: boolean;
  isCollapsedByDefault?: boolean;
};

@Entity({ name: 'viewFieldGroup', schema: 'core' })
@Index('IDX_VIEW_FIELD_GROUP_APPLICATION_ID', ['applicationId'])
@Index('IDX_VIEW_FIELD_GROUP_WORKSPACE_ID_VIEW_ID', ['workspaceId', 'viewId'])
@Index('IDX_VIEW_FIELD_GROUP_VIEW_ID', ['viewId'])
export class ViewFieldGroupEntity
  extends OverridableEntity<ViewFieldGroupOverrides>
  implements Required<ViewFieldGroupEntity>
{
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'text' })
  name: string;

  @Column({ nullable: false, type: 'double precision', default: 0 })
  position: number;

  @Column({ nullable: false, default: true })
  isVisible: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_IS_COLLAPSED_BY_DEFAULT_TO_VIEW_FIELD_GROUP_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: false, type: 'boolean' })
  isCollapsedByDefault: boolean;

  @Column({ nullable: false, type: 'uuid' })
  viewId: string;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_IS_SYSTEM_SIDE_EFFECT_TO_VIEW_FIELD_GROUP_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: false, type: 'boolean' })
  isSystemSideEffect: boolean;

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

  @ManyToOne(() => ViewEntity, (view) => view.viewFieldGroups, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'viewId' })
  view: Relation<ViewEntity>;

  @OneToMany(() => ViewFieldEntity, (viewField) => viewField.viewFieldGroup)
  viewFields: Relation<ViewFieldEntity[]>;
}
