import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';

import { type InboxAttentionPreferences } from 'twenty-shared/ai';
import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { TWENTY_PERMISSION_FLAGS } from 'twenty-shared/constants';
import { type APP_LOCALES, SOURCE_LOCALE } from 'twenty-shared/translations';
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

import { ADD_USER_WORKSPACE_INBOX_NOTIFICATION_SETTINGS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-61/add-user-workspace-inbox-notification-settings-upgrade-command-name.constant';
import { ADD_USER_WORKSPACE_DEFAULT_AVATAR_FILE_ID_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-64/add-user-workspace-default-avatar-file-id-upgrade-command-name.constant';
import { ADD_USER_WORKSPACE_INBOX_ATTENTION_PREFERENCES_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-72/add-user-workspace-inbox-attention-preferences-upgrade-command-name.constant';
import { ADD_SUSPENDED_AT_TO_USER_WORKSPACE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/add-suspended-at-to-user-workspace-upgrade-command-name.constant';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { TwoFactorAuthenticationMethodSummaryDTO } from 'src/engine/core-modules/two-factor-authentication/dto/two-factor-authentication-method.dto';
import { TwoFactorAuthenticationMethodEntity } from 'src/engine/core-modules/two-factor-authentication/entities/two-factor-authentication-method.entity';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { type WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { ObjectRecordsPermissionsDTO } from 'src/engine/permissions/dtos/object-records-permissions.dto';
import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

registerEnumType(TWENTY_PERMISSION_FLAGS, {
  name: 'PermissionFlagType',
});

@Entity({ name: 'userWorkspace', schema: 'core' })
@ObjectType('UserWorkspace')
@Index(
  'IDX_USER_WORKSPACE_USER_ID_WORKSPACE_ID_UNIQUE',
  ['userId', 'workspaceId'],
  {
    unique: true,
    where: '"deletedAt" IS NULL',
  },
)
@Index('IDX_USER_WORKSPACE_USER_ID', ['userId'])
@Index('IDX_USER_WORKSPACE_WORKSPACE_ID', ['workspaceId'])
@Index('IDX_USER_WORKSPACE_DEFAULT_AVATAR_FILE_ID', ['defaultAvatarFileId'])
export class UserWorkspaceEntity extends WorkspaceRelatedEntity {
  @Field(() => UUIDScalarType)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => UserEntity)
  @ManyToOne(() => UserEntity, (user) => user.userWorkspaces, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user: Relation<UserEntity>;

  @Field(() => UUIDScalarType, { nullable: false })
  @Column()
  userId: string;

  @Column({
    type: 'varchar',
    nullable: true,
    select: false,
    insert: false,
    update: false,
  })
  defaultAvatarUrl: WasRemovedInUpgrade<string>;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_USER_WORKSPACE_DEFAULT_AVATAR_FILE_ID_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'uuid' })
  defaultAvatarFileId: string | null;

  @ManyToOne(() => FileEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'defaultAvatarFileId' })
  defaultAvatarFile: Relation<FileEntity> | null;

  @Field(() => String, { nullable: false })
  @Column({ nullable: false, default: SOURCE_LOCALE, type: 'varchar' })
  locale: keyof typeof APP_LOCALES;

  @Field(() => String, {
    nullable: true,
    deprecationReason: 'Use inboxAttentionPreferences instead.',
  })
  @Column({
    nullable: false,
    default: 'ALL_FOLLOWED',
    type: 'varchar',
    select: false,
    insert: false,
    update: false,
  })
  inboxNotificationLevel: WasRemovedInUpgrade<string>;

  @Field(() => Boolean, { nullable: true })
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_USER_WORKSPACE_INBOX_NOTIFICATION_SETTINGS_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: true, type: 'boolean' })
  isInboxNotificationPreviewEnabled: boolean;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_USER_WORKSPACE_INBOX_ATTENTION_PREFERENCES_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, default: {}, type: 'jsonb' })
  inboxAttentionPreferences: InboxAttentionPreferences;

  @WasIntroducedInUpgrade({
    upgradeCommandName: ADD_SUSPENDED_AT_TO_USER_WORKSPACE_UPGRADE_COMMAND_NAME,
  })
  @Field(() => Date, { nullable: true })
  @Column({ nullable: true, type: 'timestamptz' })
  suspendedAt: Date | null;

  @Field()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Field()
  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @Field({ nullable: true })
  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date;

  @OneToMany(
    () => TwoFactorAuthenticationMethodEntity,
    (twoFactorAuthenticationMethod) =>
      twoFactorAuthenticationMethod.userWorkspace,
    { nullable: true },
  )
  twoFactorAuthenticationMethods: Relation<
    TwoFactorAuthenticationMethodEntity[]
  >;

  @Field(() => [TWENTY_PERMISSION_FLAGS], { nullable: true })
  permissionFlags?: TwentyPermissionFlag[];

  @Field(() => [ObjectRecordsPermissionsDTO], { nullable: true })
  objectRecordsPermissions?: ObjectRecordsPermissionsDTO[];

  @Field(() => [TwoFactorAuthenticationMethodSummaryDTO], { nullable: true })
  twoFactorAuthenticationMethodSummary?: TwoFactorAuthenticationMethodSummaryDTO[];

  @Field(() => Boolean, { nullable: true })
  isImpersonating?: boolean;
}
