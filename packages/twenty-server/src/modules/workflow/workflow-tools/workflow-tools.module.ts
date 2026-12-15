import { Module } from '@nestjs/common';

import { MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
import { CoreWorkflowServicesModule } from 'src/engine/core-modules/workflow/core-workflow-services.module';
import { AiAgentModule } from 'src/engine/metadata-modules/ai/ai-agent/ai-agent.module';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkflowSchemaModule } from 'src/modules/workflow/workflow-builder/workflow-schema/workflow-schema.module';
import { WorkflowVersionValidationModule } from 'src/modules/workflow/workflow-builder/workflow-validation/workflow-version-validation.module';
import { WorkflowVersionStepModule } from 'src/modules/workflow/workflow-builder/workflow-version-step/workflow-version-step.module';
import { WorkflowRunModule } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.module';
import { WorkflowRunnerModule } from 'src/modules/workflow/workflow-runner/workflow-runner.module';
import { DeleteWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/delete-workflow.tool';
import { DiscardWorkflowDraftTool } from 'src/modules/workflow/workflow-tools/tools/discard-workflow-draft.tool';
import { DuplicateWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/duplicate-workflow.tool';
import { GetWorkflowRunTool } from 'src/modules/workflow/workflow-tools/tools/get-workflow-run.tool';
import { GetWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/get-workflow.tool';
import { ListWorkflowLogicFunctionsTool } from 'src/modules/workflow/workflow-tools/tools/list-workflow-logic-functions.tool';
import { ListWorkflowRunsTool } from 'src/modules/workflow/workflow-tools/tools/list-workflow-runs.tool';
import { ListWorkflowsTool } from 'src/modules/workflow/workflow-tools/tools/list-workflows.tool';
import { RunWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/run-workflow.tool';
import { SaveWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/save-workflow.tool';
import { UpdateWorkflowRunTool } from 'src/modules/workflow/workflow-tools/tools/update-workflow-run.tool';
import { UpdateWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/update-workflow.tool';

@Module({
  imports: [
    CoreWorkflowServicesModule,
    WorkflowSchemaModule,
    WorkflowVersionValidationModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    AiAgentModule,
    WorkflowVersionStepModule,
    WorkflowRunModule,
    WorkflowRunnerModule,
    WorkspaceCacheModule,
  ],
  providers: [
    DeleteWorkflowTool,
    DiscardWorkflowDraftTool,
    DuplicateWorkflowTool,
    GetWorkflowRunTool,
    GetWorkflowTool,
    ListWorkflowLogicFunctionsTool,
    ListWorkflowRunsTool,
    ListWorkflowsTool,
    RunWorkflowTool,
    SaveWorkflowTool,
    UpdateWorkflowRunTool,
    UpdateWorkflowTool,
    MetadataReferenceResolverService,
  ],
})
export class WorkflowToolsModule {}
