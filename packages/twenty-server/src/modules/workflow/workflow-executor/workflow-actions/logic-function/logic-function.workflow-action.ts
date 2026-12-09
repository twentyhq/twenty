import { Injectable } from '@nestjs/common';

import { type EmailAttachment, FileFolder } from 'twenty-shared/types';
import { isDefined, resolveInput } from 'twenty-shared/utils';
import {
  type InputSchemaProperty,
  type WorkflowActionFile,
} from 'twenty-shared/workflow';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { getUserFromAuthContext } from 'src/modules/workflow/workflow-executor/utils/get-user-from-auth-context.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { findStepOrThrow } from 'src/modules/workflow/workflow-executor/utils/find-step-or-throw.util';
import { isWorkflowLogicFunctionAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/guards/is-workflow-logic-function-action.guard';
import { WorkflowLogicFunctionActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/types/workflow-logic-function-action-input.type';
import { mapLogicFunctionFilesInputs } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/utils/map-logic-function-files-inputs.util';
import { resolveEmailFiles } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/utils/resolve-email-files.util';

const LOGIC_FUNCTION_FILE_INPUT_FOLDERS = [
  FileFolder.Workflow,
  FileFolder.FilesField,
  FileFolder.EmailAttachment,
];

@Injectable()
export class LogicFunctionWorkflowAction implements WorkflowAction {
  constructor(
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly fileService: FileService,
    private readonly fileUrlService: FileUrlService,
  ) {}

  async execute({
    currentStepId,
    steps,
    context,
    runInfo,
  }: WorkflowActionInput): Promise<WorkflowActionOutput> {
    const step = findStepOrThrow({
      stepId: currentStepId,
      steps,
    });

    if (!isWorkflowLogicFunctionAction(step)) {
      throw new WorkflowStepExecutorException(
        'Step is not a logic function action',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
      );
    }

    const workflowActionInput = resolveInput(
      step.settings.input,
      context,
    ) as WorkflowLogicFunctionActionInput;

    const { workspaceId } = runInfo;

    const { flatLogicFunctionMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatLogicFunctionMaps'],
        },
      );

    const logicFunction = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: workflowActionInput.logicFunctionId,
      flatEntityMaps: flatLogicFunctionMaps,
    });

    if (!logicFunction) {
      throw new WorkflowStepExecutorException(
        `Logic function with id ${workflowActionInput.logicFunctionId} not found`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
      );
    }

    if (!isDefined(logicFunction.workflowActionTriggerSettings)) {
      throw new WorkflowStepExecutorException(
        `Logic function ${logicFunction.name} is not exposed as a workflow action`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
      );
    }

    const { authContext, application } =
      await this.workflowExecutionContextService.getExecutionContext(runInfo);

    this.workflowExecutionContextService.assertRunApplicationCanTriggerStepTargetOrThrow(
      {
        executionContext: { authContext, application },
        targetApplicationId: logicFunction.applicationId,
        targetLabel: `Logic function "${logicFunction.name}"`,
      },
    );

    const payload = await this.resolveFilesInputs({
      input: workflowActionInput.logicFunctionInput,
      properties:
        logicFunction.workflowActionTriggerSettings.inputSchema?.[0]
          ?.properties,
      workspaceId,
    });

    const result = await this.logicFunctionExecutorService.execute({
      logicFunctionId: workflowActionInput.logicFunctionId,
      workspaceId,
      payload,
      ...getUserFromAuthContext(authContext),
    });

    if (result.error) {
      return { error: result.error.errorMessage };
    }

    return { result: result.data || {} };
  }

  private async resolveFilesInputs({
    input,
    properties,
    workspaceId,
  }: {
    input: Record<string, unknown>;
    properties: Record<string, InputSchemaProperty> | undefined;
    workspaceId: string;
  }): Promise<Record<string, unknown>> {
    const attachments: EmailAttachment[] = [];

    const normalizedInput = mapLogicFunctionFilesInputs({
      input,
      properties,
      mapFiles: (files) => {
        const normalizedFiles = resolveEmailFiles(files, {});

        attachments.push(...normalizedFiles);

        return normalizedFiles;
      },
    });

    if (attachments.length === 0) {
      return normalizedInput;
    }

    const workflowActionFilesById = await this.getWorkflowActionFilesById({
      attachments,
      workspaceId,
    });

    return mapLogicFunctionFilesInputs({
      input: normalizedInput,
      properties,
      mapFiles: (files) =>
        resolveEmailFiles(files, {}).flatMap(
          ({ id }) => workflowActionFilesById.get(id) ?? [],
        ),
    });
  }

  private async getWorkflowActionFilesById({
    attachments,
    workspaceId,
  }: {
    attachments: EmailAttachment[];
    workspaceId: string;
  }): Promise<Map<string, WorkflowActionFile>> {
    const files = await this.fileService.getFilesByIds({
      fileIds: [...new Set(attachments.map(({ id }) => id))],
      workspaceId,
      allowedFileFolders: LOGIC_FUNCTION_FILE_INPUT_FOLDERS,
    });

    const filesById = new Map(files.map((file) => [file.id, file]));

    const missingAttachments = attachments.filter(
      ({ id }) => !filesById.has(id),
    );

    if (missingAttachments.length > 0) {
      throw new WorkflowStepExecutorException(
        `Files not found: ${missingAttachments
          .map(({ id, name }) => `${name} (${id})`)
          .join(', ')}`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    const namesById = new Map(attachments.map(({ id, name }) => [id, name]));

    const workflowActionFiles = await Promise.all(
      files.map(async (file): Promise<WorkflowActionFile> => {
        const fileFolder = LOGIC_FUNCTION_FILE_INPUT_FOLDERS.find(
          (allowedFileFolder) => file.path.startsWith(`${allowedFileFolder}/`),
        );

        if (!isDefined(fileFolder)) {
          throw new WorkflowStepExecutorException(
            `File not found: ${file.id}`,
            WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
          );
        }

        return {
          id: file.id,
          name: namesById.get(file.id) ?? file.id,
          mimeType: file.mimeType,
          size: file.size,
          url: await this.fileUrlService.signFileByIdUrl({
            fileId: file.id,
            workspaceId,
            fileFolder,
          }),
        };
      }),
    );

    return new Map(
      workflowActionFiles.map((workflowActionFile) => [
        workflowActionFile.id,
        workflowActionFile,
      ]),
    );
  }
}
