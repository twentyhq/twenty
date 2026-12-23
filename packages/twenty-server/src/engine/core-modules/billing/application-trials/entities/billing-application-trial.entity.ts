/* @license Enterprise */

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { CREATE_BILLING_APPLICATION_TRIAL_TABLE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-75/create-billing-application-trial-table-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

// Outlives the application installation, so installing it again does not start another trial
@Entity({ name: 'billingApplicationTrial', schema: 'core' })
@WasIntroducedInUpgrade({
  upgradeCommandName:
    CREATE_BILLING_APPLICATION_TRIAL_TABLE_UPGRADE_COMMAND_NAME,
})
@Index(
  'IDX_BILLING_APPLICATION_TRIAL_WORKSPACE_ID_APPLICATION_PRICE_UNIQUE',
  [
    'workspaceId',
    'applicationUniversalIdentifier',
    'applicationPriceUniversalIdentifier',
  ],
  { unique: true },
)
@Index('IDX_BILLING_APPLICATION_TRIAL_ENDS_AT_NOT_CONVERTED', ['endsAt'], {
  where: '"convertedAt" IS NULL',
})
export class BillingApplicationTrialEntity extends WorkspaceRelatedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'uuid' })
  applicationUniversalIdentifier: string;

  @Column({ nullable: false, type: 'uuid' })
  applicationPriceUniversalIdentifier: string;

  @Column({ nullable: false, type: 'timestamptz' })
  endsAt: Date;

  // Set once the subscription was synced after the trial ended
  @Column({ nullable: true, type: 'timestamptz' })
  convertedAt: Date | null;

  @Column({ nullable: true, type: 'timestamptz' })
  lastChargeDeclinedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
