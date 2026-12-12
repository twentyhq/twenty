import { Module } from '@nestjs/common';

import { CoreWorkflowServicesModule } from 'src/engine/core-modules/workflow/core-workflow-services.module';
import { AiAgentModule } from 'src/engine/metadata-modules/ai/ai-agent/ai-agent.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { WorkflowSchemaModule } from 'src/modules/workflow/workflow-builder/workflow-schema/workflow-schema.module';
import { WorkflowRunModule } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.module';
import { WorkflowRunnerModule } from 'src/modules/workflow/workflow-runner/workflow-runner.module';
import { WorkflowVersionStepModule } from 'src/modules/workflow/workflow-builder/workflow-version-step/workflow-version-step.module';
import { ActivateWorkflowVersionTool } from 'src/modules/workflow/workflow-tools/tools/activate-workflow-version.tool';
import { ComputeStepOutputSchemaTool } from 'src/modules/workflow/workflow-tools/tools/compute-step-output-schema.tool';
import { CreateCompleteWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/create-complete-workflow.tool';
import { CreateDraftFromWorkflowVersionTool } from 'src/modules/workflow/workflow-tools/tools/create-draft-from-workflow-version.tool';
import { CreateWorkflowVersionEdgeTool } from 'src/modules/workflow/workflow-tools/tools/create-workflow-version-edge.tool';
import { CreateWorkflowVersionStepTool } from 'src/modules/workflow/workflow-tools/tools/create-workflow-version-step.tool';
import { DeactivateWorkflowVersionTool } from 'src/modules/workflow/workflow-tools/tools/deactivate-workflow-version.tool';
import { DeleteWorkflowVersionEdgeTool } from 'src/modules/workflow/workflow-tools/tools/delete-workflow-version-edge.tool';
import { DeleteWorkflowVersionStepTool } from 'src/modules/workflow/workflow-tools/tools/delete-workflow-version-step.tool';
import { DeleteWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/delete-workflow.tool';
import { DiscardWorkflowDraftTool } from 'src/modules/workflow/workflow-tools/tools/discard-workflow-draft.tool';
import { DuplicateWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/duplicate-workflow.tool';
import { GetWorkflowCurrentVersionTool } from 'src/modules/workflow/workflow-tools/tools/get-workflow-current-version.tool';
import { GetWorkflowRunTool } from 'src/modules/workflow/workflow-tools/tools/get-workflow-run.tool';
import { ListWorkflowLogicFunctionsTool } from 'src/modules/workflow/workflow-tools/tools/list-workflow-logic-functions.tool';
import { ListWorkflowRunsTool } from 'src/modules/workflow/workflow-tools/tools/list-workflow-runs.tool';
import { ListWorkflowVersionsTool } from 'src/modules/workflow/workflow-tools/tools/list-workflow-versions.tool';
import { ListWorkflowsTool } from 'src/modules/workflow/workflow-tools/tools/list-workflows.tool';
import { RetryWorkflowRunTool } from 'src/modules/workflow/workflow-tools/tools/retry-workflow-run.tool';
import { RunWorkflowVersionTool } from 'src/modules/workflow/workflow-tools/tools/run-workflow-version.tool';
import { StopWorkflowRunTool } from 'src/modules/workflow/workflow-tools/tools/stop-workflow-run.tool';
import { SubmitWorkflowFormStepTool } from 'src/modules/workflow/workflow-tools/tools/submit-workflow-form-step.tool';
import { UpdateWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/update-workflow.tool';
import { UpdateWorkflowVersionStepTool } from 'src/modules/workflow/workflow-tools/tools/update-workflow-version-step.tool';
import { UpdateWorkflowVersionTriggerTool } from 'src/modules/workflow/workflow-tools/tools/update-workflow-version-trigger.tool';
import { ValidateWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/validate-workflow.tool';

@Module({
  imports: [
    CoreWorkflowServicesModule,
    WorkflowSchemaModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    AiAgentModule,
    WorkflowVersionStepModule,
    WorkflowRunModule,
    WorkflowRunnerModule,
  ],
  providers: [
    ActivateWorkflowVersionTool,
    ComputeStepOutputSchemaTool,
    CreateCompleteWorkflowTool,
    CreateDraftFromWorkflowVersionTool,
    CreateWorkflowVersionEdgeTool,
    CreateWorkflowVersionStepTool,
    DeactivateWorkflowVersionTool,
    DeleteWorkflowVersionEdgeTool,
    DeleteWorkflowVersionStepTool,
    DeleteWorkflowTool,
    DiscardWorkflowDraftTool,
    DuplicateWorkflowTool,
    GetWorkflowCurrentVersionTool,
    GetWorkflowRunTool,
    ListWorkflowLogicFunctionsTool,
    ListWorkflowRunsTool,
    ListWorkflowVersionsTool,
    ListWorkflowsTool,
    RetryWorkflowRunTool,
    RunWorkflowVersionTool,
    StopWorkflowRunTool,
    SubmitWorkflowFormStepTool,
    UpdateWorkflowTool,
    UpdateWorkflowVersionStepTool,
    UpdateWorkflowVersionTriggerTool,
    ValidateWorkflowTool,
  ],
})
export class WorkflowToolsModule {}
