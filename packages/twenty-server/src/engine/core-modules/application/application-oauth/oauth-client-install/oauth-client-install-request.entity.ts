import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Relation,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_OAUTH_CLIENT_INSTALL_REQUEST_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/add-oauth-client-install-request-upgrade-command-name.constant';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

// Installing the client deletes its requests, so a row is either pending or declined
@Entity({ name: 'oAuthClientInstallRequest', schema: 'core' })
@Index(
  'IDX_OAUTH_CLIENT_INSTALL_REQUEST_REGISTRATION_MEMBER_UNIQUE',
  ['applicationRegistrationId', 'userWorkspaceId'],
  { unique: true },
)
@Index('IDX_OAUTH_CLIENT_INSTALL_REQUEST_WORKSPACE_ID', ['workspaceId'])
@WasIntroducedInUpgrade({
  upgradeCommandName: ADD_OAUTH_CLIENT_INSTALL_REQUEST_UPGRADE_COMMAND_NAME,
})
export class OAuthClientInstallRequestEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ApplicationRegistrationEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'applicationRegistrationId' })
  applicationRegistration: Relation<ApplicationRegistrationEntity>;

  @Column({ type: 'uuid' })
  applicationRegistrationId: string;

  @ManyToOne(() => UserWorkspaceEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userWorkspaceId' })
  userWorkspace: Relation<UserWorkspaceEntity>;

  @Index('IDX_OAUTH_CLIENT_INSTALL_REQUEST_USER_WORKSPACE_ID')
  @Column({ type: 'uuid' })
  userWorkspaceId: string;

  @Column({ type: 'timestamptz', nullable: true })
  declinedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
