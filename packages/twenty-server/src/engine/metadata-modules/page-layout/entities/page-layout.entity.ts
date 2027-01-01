import { ObjectType } from '@nestjs/graphql';

import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_PRIVACY_TO_PAGE_LAYOUT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-78/add-privacy-to-page-layout-upgrade-command-name.constant';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { ADD_IS_SYSTEM_SIDE_EFFECT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-15/is-system-side-effect-upgrade-command-name.constant';
import { ADD_PAGE_LAYOUT_IS_FIRST_TAB_PINNED_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-38/add-page-layout-is-first-tab-pinned-upgrade-command-name.constant';
import { ADD_PAGE_LAYOUT_IS_FULL_WIDTH_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-72/add-page-layout-is-full-width-upgrade-command-name.constant';
import { ADD_PAGE_LAYOUT_WIDTH_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-72/add-page-layout-width-upgrade-command-name.constant';
import { type WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { NavigationMenuItemEntity } from 'src/engine/metadata-modules/navigation-menu-item/entities/navigation-menu-item.entity';
import { ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { PageLayoutFilterEntity } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';
import { PageLayoutTabEntity } from 'src/engine/metadata-modules/page-layout-tab/entities/page-layout-tab.entity';
import { PageLayoutType, PageLayoutWidth } from 'twenty-shared/types';
import { SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';

@Entity({ name: 'pageLayout', schema: 'core' })
@Index('IDX_PAGE_LAYOUT_APPLICATION_ID', ['applicationId'])
@ObjectType('PageLayout')
@Index(
  'IDX_PAGE_LAYOUT_OBJECT_METADATA_ID_WORKSPACE_ID',
  ['objectMetadataId', 'workspaceId'],
  { where: '"objectMetadataId" IS NOT NULL' },
)
@Index(
  'IDX_PAGE_LAYOUT_DEFAULT_TAB_TO_FOCUS_ID',
  ['defaultTabToFocusOnMobileAndSidePanelId'],
  { where: '"defaultTabToFocusOnMobileAndSidePanelId" IS NOT NULL' },
)
@Index('IDX_PAGE_LAYOUT_CREATED_BY_USER_WORKSPACE', [
  'createdByUserWorkspaceId',
])
export class PageLayoutEntity
  extends SyncableEntity
  implements Required<PageLayoutEntity>
{
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false })
  name: string;

  @Column({
    type: 'enum',
    enum: Object.values(PageLayoutType),
    nullable: false,
    default: PageLayoutType.RECORD_PAGE,
  })
  type: PageLayoutType;

  @Column({ nullable: true, type: 'uuid' })
  objectMetadataId: string | null;

  @ManyToOne(() => ObjectMetadataEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'objectMetadataId' })
  objectMetadata: Relation<ObjectMetadataEntity> | null;

  @OneToMany(() => PageLayoutTabEntity, (tab) => tab.pageLayout, {
    cascade: true,
  })
  tabs: Relation<PageLayoutTabEntity[]>;

  @OneToMany(() => PageLayoutFilterEntity, (filter) => filter.pageLayout, {
    cascade: true,
  })
  filters: Relation<PageLayoutFilterEntity[]>;

  @OneToMany(
    () => NavigationMenuItemEntity,
    (navigationMenuItem) => navigationMenuItem.pageLayout,
  )
  navigationMenuItems: Relation<NavigationMenuItemEntity[]>;

  @Column({ nullable: true, type: 'uuid' })
  defaultTabToFocusOnMobileAndSidePanelId: string | null;

  @ManyToOne(() => PageLayoutTabEntity, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'defaultTabToFocusOnMobileAndSidePanelId' })
  defaultTabToFocusOnMobileAndSidePanel: Relation<PageLayoutTabEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_IS_SYSTEM_SIDE_EFFECT_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: false, type: 'boolean' })
  isSystemSideEffect: boolean;

  // Record pages render their first tab as a pinned side column; unpinning it
  // hands that tab back to the tab list without picking another one.
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_PAGE_LAYOUT_IS_FIRST_TAB_PINNED_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: true, type: 'boolean' })
  isFirstTabPinned: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_PAGE_LAYOUT_IS_FULL_WIDTH_UPGRADE_COMMAND_NAME,
  })
  @Column({
    nullable: false,
    default: true,
    type: 'boolean',
    select: false,
    insert: false,
    update: false,
  })
  isFullWidth: WasRemovedInUpgrade<boolean>;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_PAGE_LAYOUT_WIDTH_UPGRADE_COMMAND_NAME,
  })
  @Column({
    type: 'enum',
    enum: Object.values(PageLayoutWidth),
    nullable: false,
    default: PageLayoutWidth.WIDE,
  })
  width: PageLayoutWidth;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_PRIVACY_TO_PAGE_LAYOUT_UPGRADE_COMMAND_NAME,
  })
  @Column({ type: 'boolean', nullable: false, default: false })
  isPrivate: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_PRIVACY_TO_PAGE_LAYOUT_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  createdByUserWorkspaceId: string | null;

  @ManyToOne(() => UserWorkspaceEntity, { onDelete: 'SET NULL' })
  @JoinColumn({
    name: 'createdByUserWorkspaceId',
    foreignKeyConstraintName: 'FK_PAGE_LAYOUT_CREATED_BY_USER_WORKSPACE_ID',
  })
  createdBy: Relation<UserWorkspaceEntity> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
