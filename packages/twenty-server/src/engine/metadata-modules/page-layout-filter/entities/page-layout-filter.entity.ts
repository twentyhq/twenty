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
import { PAGE_LAYOUT_FILTER_TYPES } from 'twenty-shared/constants';
import { type PageLayoutFilterType } from 'twenty-shared/types';

import { ADD_PAGE_LAYOUT_FILTER_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-67/add-page-layout-filter-upgrade-command-name.constant';
import { ADD_RELATION_PAGE_LAYOUT_FILTER_TYPE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-73/add-relation-page-layout-filter-type-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { type PageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/page-layout-filter/types/page-layout-filter-default-value.type';
import { PageLayoutEntity } from 'src/engine/metadata-modules/page-layout/entities/page-layout.entity';
import { OverridableEntity } from 'src/engine/workspace-manager/types/overridable-entity.type';
import { type JsonbProperty } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/jsonb-property.type';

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
@Index('IDX_PAGE_LAYOUT_FILTER_PAGE_LAYOUT_ID', ['pageLayoutId'])
@Index('IDX_PAGE_LAYOUT_FILTER_FIELD_METADATA_ID', ['fieldMetadataId'])
@Index('IDX_PAGE_LAYOUT_FILTER_TARGET_OBJECT_METADATA_ID', [
  'targetObjectMetadataId',
])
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
  type: PageLayoutFilterType;

  // Select filters only: the field whose options the filter offers.
  @Column({ nullable: true, type: 'uuid' })
  fieldMetadataId: string | null;

  @ManyToOne(() => FieldMetadataEntity, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'fieldMetadataId' })
  fieldMetadata: Relation<FieldMetadataEntity> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_RELATION_PAGE_LAYOUT_FILTER_TYPE_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  targetObjectMetadataId: string | null;

  @ManyToOne(() => ObjectMetadataEntity, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'targetObjectMetadataId' })
  targetObjectMetadata: Relation<ObjectMetadataEntity> | null;

  @Column({ nullable: true, type: 'jsonb' })
  defaultValue: JsonbProperty<PageLayoutFilterDefaultValue> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
