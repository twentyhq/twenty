import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_PAGE_LAYOUT_FILTER_BINDING_FIELD_PATH_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-67/add-page-layout-filter-binding-field-path-upgrade-command-name.constant';
import { ADD_PAGE_LAYOUT_FILTER_BINDING_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-67/add-page-layout-filter-binding-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { PageLayoutFilterEntity } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';
import { PageLayoutWidgetEntity } from 'src/engine/metadata-modules/page-layout-widget/entities/page-layout-widget.entity';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';

type PageLayoutFilterBindingOverrides = {
  isActive?: boolean;
};

@Entity({ name: 'pageLayoutFilterBinding', schema: 'core' })
@WasIntroducedInUpgrade({
  upgradeCommandName: ADD_PAGE_LAYOUT_FILTER_BINDING_UPGRADE_COMMAND_NAME,
})
@Index('IDX_PAGE_LAYOUT_FILTER_BINDING_APPLICATION_ID', ['applicationId'])
@Index('IDX_PAGE_LAYOUT_FILTER_BINDING_WIDGET_ID', ['pageLayoutWidgetId'])
@Index('IDX_PAGE_LAYOUT_FILTER_BINDING_FIELD_METADATA_ID', ['fieldMetadataId'])
@Index(
  'IDX_PAGE_LAYOUT_FILTER_BINDING_RELATION_TARGET_FIELD_ID',
  ['relationTargetFieldMetadataId'],
  { where: '"relationTargetFieldMetadataId" IS NOT NULL' },
)
@Index(
  'IDX_PAGE_LAYOUT_FILTER_BINDING_FILTER_ID_WIDGET_ID',
  ['pageLayoutFilterId', 'pageLayoutWidgetId'],
  { unique: true },
)
export class PageLayoutFilterBindingEntity
  extends OverridableEntity<PageLayoutFilterBindingOverrides>
  implements Required<PageLayoutFilterBindingEntity>
{
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'uuid' })
  pageLayoutFilterId: string;

  @ManyToOne(() => PageLayoutFilterEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'pageLayoutFilterId' })
  pageLayoutFilter: Relation<PageLayoutFilterEntity>;

  @Column({ nullable: false, type: 'uuid' })
  pageLayoutWidgetId: string;

  @ManyToOne(() => PageLayoutWidgetEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'pageLayoutWidgetId' })
  pageLayoutWidget: Relation<PageLayoutWidgetEntity>;

  @Column({ nullable: false, type: 'uuid' })
  fieldMetadataId: string;

  @ManyToOne(() => FieldMetadataEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'fieldMetadataId' })
  fieldMetadata: Relation<FieldMetadataEntity>;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_PAGE_LAYOUT_FILTER_BINDING_FIELD_PATH_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  relationTargetFieldMetadataId: string | null;

  @ManyToOne(() => FieldMetadataEntity, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'relationTargetFieldMetadataId' })
  relationTargetFieldMetadata: Relation<FieldMetadataEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_PAGE_LAYOUT_FILTER_BINDING_FIELD_PATH_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'text' })
  subFieldName: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
