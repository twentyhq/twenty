import { Field, ObjectType } from '@nestjs/graphql';
import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_BILLING_OPERATION_AMOUNTS_TO_APPLICATION_REGISTRATION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-75/add-billing-operation-amounts-to-application-registration-upgrade-command-name.constant';
import { ADD_BILLING_PRICES_TO_APPLICATION_REGISTRATION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-75/add-billing-prices-to-application-registration-upgrade-command-name.constant';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import {
  type ApplicationBillingPrice,
  type Manifest,
} from 'twenty-shared/application';
import { ApplicationRegistrationVariableEntity } from 'src/engine/core-modules/application/application-registration-variable/application-registration-variable.entity';
import { ApplicationRegistrationVersionEntity } from 'src/engine/core-modules/application/application-registration-version/application-registration-version.entity';
import { type ApplicationRegistrationBillingOperationAmount } from 'src/engine/core-modules/application/application-registration/types/application-registration-billing-operation-amount.type';
import { type ApplicationRegistrationGalleryImage } from 'src/engine/core-modules/application/application-registration/types/application-registration-gallery-image.type';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { type WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { WasRenamedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-renamed-in-upgrade.decorator';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

@Entity({ name: 'applicationRegistration', schema: 'core' })
@ObjectType('ApplicationRegistration')
@Index(
  'IDX_APPLICATION_REGISTRATION_UNIVERSAL_IDENTIFIER_UNIQUE',
  ['universalIdentifier'],
  {
    unique: true,
    where: '"deletedAt" IS NULL',
  },
)
@Index(
  'IDX_APPLICATION_REGISTRATION_OAUTH_CLIENT_ID_UNIQUE',
  ['oAuthClientId'],
  {
    unique: true,
    where: '"deletedAt" IS NULL',
  },
)
@Index('IDX_APPLICATION_REGISTRATION_CREATED_BY_USER_ID', ['createdByUserId'])
@Index('IDX_APPLICATION_REGISTRATION_WORKSPACE_ID', ['ownerWorkspaceId'])
@Check(
  'CHK_NPM_HAS_SOURCE_PACKAGE',
  `"sourceType" <> 'npm' OR "sourcePackage" IS NOT NULL`,
)
export class ApplicationRegistrationEntity {
  @Field(() => UUIDScalarType)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ nullable: false, type: 'uuid' })
  universalIdentifier: string;

  @Field()
  @Column({ nullable: false, type: 'text' })
  name: string;

  @Field()
  @Column({ nullable: false, type: 'text' })
  oAuthClientId: string;

  @Column({ nullable: true, type: 'text' })
  oAuthClientSecretHash: string | null;

  @Field(() => [String])
  @Column({ type: 'text', array: true, default: '{}' })
  oAuthRedirectUris: string[];

  @Field(() => [String])
  @Column({ type: 'text', array: true, default: '{}' })
  oAuthScopes: string[];

  @Column({ nullable: true, type: 'uuid' })
  createdByUserId: string | null;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'createdByUserId' })
  createdByUser: Relation<UserEntity> | null;

  // Null for catalog-synced marketplace apps, managed from the Admin Panel
  @Field(() => UUIDScalarType, { nullable: true })
  @Column({ name: 'workspaceId', nullable: true, type: 'uuid' })
  ownerWorkspaceId: string | null;

  @ManyToOne(() => WorkspaceEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'workspaceId' })
  workspace: Relation<WorkspaceEntity> | null;

  @Field(() => ApplicationRegistrationSourceType)
  @Column({
    type: 'text',
    default: ApplicationRegistrationSourceType.LOCAL,
  })
  sourceType: ApplicationRegistrationSourceType;

  @Field(() => String, { nullable: true })
  @Column({ nullable: true, type: 'text' })
  sourcePackage: string | null;

  @Column({ nullable: true, type: 'uuid' })
  tarballFileId: string | null;

  @OneToOne(() => FileEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'tarballFileId' })
  tarballFile: Relation<FileEntity> | null;

  @Field(() => String, { nullable: true })
  @Column({ nullable: true, type: 'text' })
  latestAvailableVersion: string | null;

  @Field(() => Boolean)
  @Column({ type: 'boolean', default: false })
  isListed: boolean;

  @Column({ name: 'isVetted', type: 'boolean', default: false })
  @WasRenamedInUpgrade([
    {
      previousName: 'isFeatured',
      upgradeCommandName:
        '2.20.0_RenameIsFeaturedToIsVettedOnApplicationRegistrationFastInstanceCommand_1783527064000',
    },
  ])
  isVetted: WasRemovedInUpgrade<boolean>;

  // Auto-installed on new workspaces; existing ones are backfilled by the `install-pre-installed-apps` command
  @Field(() => Boolean)
  @Column({ type: 'boolean', default: false })
  isPreInstalled: boolean;

  @Column({ type: 'jsonb', nullable: true })
  manifest: Manifest | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddLogoToApplicationRegistrationFastInstanceCommand_1783069672191',
  })
  logo: string | null;

  @Column({ nullable: true, type: 'uuid' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.21.0_AddLogoFileIdToApplicationRegistrationFastInstanceCommand_1783945979243',
  })
  logoFileId: string | null;

  @OneToOne(() => FileEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'logoFileId' })
  logoFile: Relation<FileEntity> | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddDisplayFieldsToApplicationRegistrationFastInstanceCommand_1783073776590',
  })
  description: string | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddDisplayFieldsToApplicationRegistrationFastInstanceCommand_1783073776590',
  })
  author: string | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddDisplayFieldsToApplicationRegistrationFastInstanceCommand_1783073776590',
  })
  category: string | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddDisplayFieldsToApplicationRegistrationFastInstanceCommand_1783073776590',
  })
  websiteUrl: string | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddDisplayFieldsToApplicationRegistrationFastInstanceCommand_1783073776590',
  })
  aboutDescription: string | null;

  // Free text: tiered, per-minute or per-match pricing cannot fit a single rate
  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.38.0_AddPricingDescriptionToApplicationRegistrationFastInstanceCommand_1788340844000',
  })
  pricingDescription: string | null;

  @Column({ type: 'jsonb', nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_BILLING_PRICES_TO_APPLICATION_REGISTRATION_UPGRADE_COMMAND_NAME,
  })
  billingPrices: ApplicationBillingPrice[] | null;

  @Column({ type: 'jsonb', nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_BILLING_OPERATION_AMOUNTS_TO_APPLICATION_REGISTRATION_UPGRADE_COMMAND_NAME,
  })
  billingOperationAmounts: Record<
    string,
    ApplicationRegistrationBillingOperationAmount
  > | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddDisplayFieldsToApplicationRegistrationFastInstanceCommand_1783073776590',
  })
  termsUrl: string | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddDisplayFieldsToApplicationRegistrationFastInstanceCommand_1783073776590',
  })
  emailSupport: string | null;

  @Column({ nullable: true, type: 'text' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddDisplayFieldsToApplicationRegistrationFastInstanceCommand_1783073776590',
  })
  issueReportUrl: string | null;

  @Column({ type: 'text', array: true, default: '{}' })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.19.0_AddDisplayFieldsToApplicationRegistrationFastInstanceCommand_1783073776590',
  })
  screenshots: string[];

  @OneToMany(
    () => ApplicationRegistrationVariableEntity,
    (variable) => variable.applicationRegistration,
    { onDelete: 'CASCADE' },
  )
  variables: Relation<ApplicationRegistrationVariableEntity[]>;

  @OneToMany(
    () => ApplicationRegistrationVersionEntity,
    (version) => version.applicationRegistration,
    { onDelete: 'CASCADE' },
  )
  versions: Relation<ApplicationRegistrationVersionEntity[]>;

  @Column({ type: 'jsonb', nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      '2.20.0_AddGalleryImagesToApplicationRegistrationFastInstanceCommand_1783615890055',
  })
  galleryImages: ApplicationRegistrationGalleryImage[] | null;

  @Field()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Field()
  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
