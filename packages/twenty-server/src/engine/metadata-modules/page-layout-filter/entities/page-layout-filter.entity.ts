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

import { ADD_PAGE_LAYOUT_FILTER_TYPE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-67/add-page-layout-filter-type-upgrade-command-name.constant';
import { ADD_PAGE_LAYOUT_FILTER_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-67/add-page-layout-filter-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';
import { PageLayoutEntity } from 'src/engine/metadata-modules/page-layout/entities/page-layout.entity';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';
import { type JsonbProperty } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/jsonb-property.type';

const PAGE_LAYOUT_FILTER_TYPES = ['DATE'] as const;

export type PageLayoutFilterType = (typeof PAGE_LAYOUT_FILTER_TYPES)[number];

export type PageLayoutFilterOverrides = {
  isActive?: boolean;
  label?: string;
  position?: number;
  icon?: string | null;
};

@Entity({ name: 'pageLayoutFilter', schema: 'core' })
@WasIntroducedInUpgrade({
  upgradeCommandName: ADD_PAGE_LAYOUT_FILTER_UPGRADE_COMMAND_NAME,
})
@Index('IDX_PAGE_LAYOUT_FILTER_APPLICATION_ID', ['applicationId'])
@Index(
  'IDX_PAGE_LAYOUT_FILTER_WORKSPACE_ID_PAGE_LAYOUT_ID',
  ['workspaceId', 'pageLayoutId'],
  { where: '"deletedAt" IS NULL' },
)
@Index('IDX_PAGE_LAYOUT_FILTER_PAGE_LAYOUT_ID', ['pageLayoutId'])
@Index('IDX_PAGE_LAYOUT_FILTER_FIELD_METADATA_ID', ['fieldMetadataId'])
export class PageLayoutFilterEntity
  extends OverridableEntity<PageLayoutFilterOverrides>
  implements Required<PageLayoutFilterEntity>
{
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'uuid' })
  pageLayoutId: string;

  @ManyToOne(() => PageLayoutEntity, (pageLayout) => pageLayout.filters, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'pageLayoutId' })
  pageLayout: Relation<PageLayoutEntity>;

  @Column({ nullable: false, type: 'text' })
  label: string;

  @Column({ nullable: true, type: 'varchar' })
  icon: string | null;

  @Column({ nullable: false, type: 'float', default: 0 })
  position: number;

  @Column({
    type: 'enum',
    enum: [...PAGE_LAYOUT_FILTER_TYPES],
    enumName: 'pageLayoutFilterType',
  })
  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_PAGE_LAYOUT_FILTER_TYPE_UPGRADE_COMMAND_NAME,
  })
  type: PageLayoutFilterType;

  @Column({ nullable: true, type: 'uuid' })
  fieldMetadataId: string | null;

  @ManyToOne(() => FieldMetadataEntity, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'fieldMetadataId' })
  fieldMetadata: Relation<FieldMetadataEntity> | null;

  @Column({ nullable: true, type: 'jsonb' })
  defaultValue: JsonbProperty<PageLayoutFilterDefaultValue> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
