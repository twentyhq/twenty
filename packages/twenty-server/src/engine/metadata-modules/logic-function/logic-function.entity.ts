import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  AppEventTriggerSettings,
  CronTriggerSettings,
  DatabaseEventTriggerSettings,
  HttpRouteTriggerSettings,
  ServerRouteTriggerSettings,
  ToolTriggerSettings,
  WorkflowActionTriggerSettings,
} from 'twenty-shared/application';

import { ADD_APP_EVENT_TRIGGER_SETTINGS_TO_LOGIC_FUNCTION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-66/add-app-event-trigger-settings-to-logic-function-upgrade-command-name.constant';
import { ADD_JOB_CONFIG_TO_WORKFLOW_AND_LOGIC_FUNCTION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-58/add-job-config-to-workflow-and-logic-function-upgrade-command-name.constant';
import { ADD_LOGIC_FUNCTION_REQUIRED_PERMISSION_FLAGS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-76/add-logic-function-required-permission-flags-upgrade-command-name.constant';
import { ADD_LOGIC_FUNCTION_JOB_FAILURE_HANDLER_NAME_AND_RETRY_LIMIT_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-63/add-logic-function-job-failure-handler-name-and-retry-limit-upgrade-command-name.constant';
import { DROP_JOB_CONFIG_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-61/drop-job-config-upgrade-command-name.constant';
import { RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-logic-function-and-agent-triggers-upgrade-command-name.constant';
import { type MessageQueueJobConfig } from 'src/engine/core-modules/message-queue/types/message-queue-job-config.type';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { WasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';
import { type JsonbProperty } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/jsonb-property.type';

export const DEFAULT_LOGIC_FUNCTION_TIMEOUT_SECONDS = 300;

export const LOGIC_FUNCTION_RUNTIME = 'nodejs26.x';

export enum LogicFunctionExecutionMode {
  LIVE = 'LIVE',
  PREBUILT = 'PREBUILT',
}

@Entity('logicFunction')
@Index('IDX_LOGIC_FUNCTION_APPLICATION_ID', ['applicationId'])
@Index('IDX_LOGIC_FUNCTION_ID_DELETED_AT', ['id', 'deletedAt'])
export class LogicFunctionEntity
  extends SyncableEntity
  implements Required<LogicFunctionEntity>
{
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false })
  name: string;

  @Column({ nullable: false })
  sourceHandlerPath: string;

  @Column({ nullable: false })
  builtHandlerPath: string;

  @Column({ nullable: false })
  handlerName: string;

  @Column({ nullable: true, type: 'varchar' })
  description: string | null;

  // Functions run on LOGIC_FUNCTION_RUNTIME; nothing reads this column, dropped in 2.68
  @Column({
    type: 'varchar',
    nullable: true,
    select: false,
    insert: false,
    update: false,
  })
  runtime: WasRemovedInUpgrade<string | null>;

  @Column({ nullable: false, default: DEFAULT_LOGIC_FUNCTION_TIMEOUT_SECONDS })
  @Check(`"timeoutSeconds" >= 1 AND "timeoutSeconds" <= 900`)
  timeoutSeconds: number;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_LOGIC_FUNCTION_JOB_FAILURE_HANDLER_NAME_AND_RETRY_LIMIT_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'varchar' })
  jobFailureHandlerName: string | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_LOGIC_FUNCTION_JOB_FAILURE_HANDLER_NAME_AND_RETRY_LIMIT_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'int' })
  retryLimit: number | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_LOGIC_FUNCTION_REQUIRED_PERMISSION_FLAGS_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: false, type: 'jsonb', default: [] })
  requiredPermissionFlagUniversalIdentifiers: JsonbProperty<string[]>;

  @Column({ nullable: true, type: 'text' })
  checksum: string | null;

  @Column({ nullable: false, type: 'boolean', default: true })
  isBuildUpToDate: boolean;

  @Column({
    type: 'enum',
    enum: LogicFunctionExecutionMode,
    default: LogicFunctionExecutionMode.LIVE,
    nullable: false,
  })
  executionMode: LogicFunctionExecutionMode;

  // Triggers have their own table; upgrades from before 2.77 still read these columns, dropped in 2.79
  @WasRemovedInUpgrade({
    upgradeCommandName:
      RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
    isDropDeferred: true,
  })
  @Column({ nullable: true, type: 'jsonb' })
  cronTriggerSettings: WasRemovedInUpgrade<JsonbProperty<CronTriggerSettings> | null>;

  @WasRemovedInUpgrade({
    upgradeCommandName:
      RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
    isDropDeferred: true,
  })
  @Column({ nullable: true, type: 'jsonb' })
  databaseEventTriggerSettings: WasRemovedInUpgrade<JsonbProperty<DatabaseEventTriggerSettings> | null>;

  @WasRemovedInUpgrade({
    upgradeCommandName:
      RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
    isDropDeferred: true,
  })
  @Column({ nullable: true, type: 'jsonb' })
  httpRouteTriggerSettings: WasRemovedInUpgrade<JsonbProperty<HttpRouteTriggerSettings> | null>;

  @Column({ nullable: true, type: 'jsonb' })
  serverRouteTriggerSettings: JsonbProperty<ServerRouteTriggerSettings> | null;

  @Column({ nullable: true, type: 'jsonb' })
  toolTriggerSettings: JsonbProperty<ToolTriggerSettings> | null;

  @Column({ nullable: true, type: 'jsonb' })
  workflowActionTriggerSettings: JsonbProperty<WorkflowActionTriggerSettings> | null;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_APP_EVENT_TRIGGER_SETTINGS_TO_LOGIC_FUNCTION_UPGRADE_COMMAND_NAME,
  })
  @WasRemovedInUpgrade({
    upgradeCommandName:
      RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
    isDropDeferred: true,
  })
  @Column({ nullable: true, type: 'jsonb' })
  appEventTriggerSettings: WasRemovedInUpgrade<JsonbProperty<AppEventTriggerSettings> | null>;

  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_JOB_CONFIG_TO_WORKFLOW_AND_LOGIC_FUNCTION_UPGRADE_COMMAND_NAME,
  })
  @WasRemovedInUpgrade({
    upgradeCommandName: DROP_JOB_CONFIG_UPGRADE_COMMAND_NAME,
  })
  // Unused since 2.60. Servers still on 2.59 select it during an upgrade, so the drop waits for 2.61.
  @Column({ nullable: true, type: 'jsonb' })
  jobConfig: WasRemovedInUpgrade<JsonbProperty<MessageQueueJobConfig> | null>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
