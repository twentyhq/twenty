import {
  TRIGGER_TYPES,
  type TriggerSettings,
  type TriggerTargetSettings,
  type TriggerType,
} from 'twenty-shared/application';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import { ADD_TRIGGER_TABLE_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-76/add-trigger-table-upgrade-command-name.constant';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { LogicFunctionEntity } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';
import { type JsonbProperty } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/jsonb-property.type';

@Entity({ name: 'trigger', schema: 'core' })
@WasIntroducedInUpgrade({
  upgradeCommandName: ADD_TRIGGER_TABLE_UPGRADE_COMMAND_NAME,
})
@Index('IDX_TRIGGER_APPLICATION_ID', ['applicationId'])
@Index('IDX_TRIGGER_LOGIC_FUNCTION_ID', ['logicFunctionId'])
@Index('IDX_TRIGGER_AGENT_ID', ['agentId'])
@Index('IDX_TRIGGER_WORKFLOW_ID', ['workflowId'])
@Check(
  'CHK_trigger_single_target',
  '(("logicFunctionId" IS NOT NULL)::int + ("agentId" IS NOT NULL)::int + ("workflowId" IS NOT NULL)::int) = 1',
)
export class TriggerEntity<TTriggerType extends TriggerType = TriggerType>
  extends SyncableEntity
  implements Required<TriggerEntity>
{
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'enum', enum: TRIGGER_TYPES })
  type: TTriggerType;

  @Column({ nullable: false, type: 'jsonb' })
  settings: JsonbProperty<TriggerSettings<TTriggerType>>;

  @Column({ nullable: false, type: 'boolean', default: true })
  isActive: boolean;

  @Column({ nullable: true, type: 'uuid' })
  logicFunctionId: string | null;

  @ManyToOne(() => LogicFunctionEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'logicFunctionId' })
  logicFunction: Relation<LogicFunctionEntity> | null;

  @Column({ nullable: true, type: 'uuid' })
  agentId: string | null;

  @ManyToOne(() => AgentEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'agentId' })
  agent: Relation<AgentEntity> | null;

  @Column({ nullable: true, type: 'uuid' })
  workflowId: string | null;

  @ManyToOne(() => WorkflowEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'workflowId' })
  workflow: Relation<WorkflowEntity> | null;

  // How the target runs once the trigger fired; a logic function takes none
  @Column({ nullable: true, type: 'jsonb' })
  targetSettings: JsonbProperty<TriggerTargetSettings>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
