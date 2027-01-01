import { isDefined } from 'twenty-shared/utils';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { Injectable, Logger } from '@nestjs/common';

import path from 'path';

import {
  CODE_INTERPRETER_MAX_INPUT_FILE_SIZE_BYTES,
  type CodeExecutionData,
  type CodeExecutionFile,
  type CodeExecutionState,
} from 'twenty-shared/ai';
import { FileFolder } from 'twenty-shared/types';
import { v4 } from 'uuid';

import {
  type InputFile,
  type OutputFile,
} from 'src/engine/core-modules/code-interpreter/drivers/interfaces/code-interpreter-driver.interface';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { buildUsageRefusalException } from 'src/engine/core-modules/billing/utils/build-usage-refusal-exception.util';
import { ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import {
  CODE_INTERPRETER_MAX_OUTPUT_LENGTH,
  CODE_INTERPRETER_UPDATE_INTERVAL_MS,
} from 'src/engine/core-modules/code-interpreter/code-interpreter.constants';
import { CodeInterpreterService } from 'src/engine/core-modules/code-interpreter/code-interpreter.service';
import { truncateCodeInterpreterOutput } from 'src/engine/core-modules/code-interpreter/utils/truncate-code-interpreter-output.util';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { CodeInterpreterInputZodSchema } from 'src/engine/core-modules/tool/tools/code-interpreter-tool/code-interpreter-tool.schema';
import { TWENTY_MCP_HELPER } from 'src/engine/core-modules/tool/tools/code-interpreter-tool/twenty-mcp-helper.constant';
import {
  type CodeInterpreterFileInput,
  type CodeInterpreterInput,
} from 'src/engine/core-modules/tool/tools/code-interpreter-tool/types/code-interpreter-input.type';
import { buildCodeInterpreterSpenders } from 'src/engine/core-modules/tool/tools/code-interpreter-tool/utils/build-code-interpreter-spenders.util';
import { buildCodeExecutionUsage } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/build-code-execution-usage.util';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UsageLimitQuotaService } from 'src/engine/core-modules/usage-limit/services/usage-limit-quota.service';
import { UsageQuotaAdmissionService } from 'src/engine/core-modules/usage-limit/services/usage-quota-admission.service';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { type UsageSpenders } from 'src/engine/core-modules/usage/types/usage-spenders.type';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

type SandboxPrincipal = {
  workspaceId: string;
  applicationId: string;
  userId?: string;
  userWorkspaceId?: string;
  limits: AccessLimit[];
};

@Injectable()
export class CodeInterpreterTool implements Tool {
  private readonly logger = new Logger(CodeInterpreterTool.name);

  description =
    'Execute Python code in a sandboxed environment for data analysis, CSV processing, calculations, and chart generation. Returns stdout, stderr, and generated files. Input files are available at /home/user/{filename}. Files attached to records can be passed by their signed url. Save output files (charts, reports) to /home/user/output/ using plt.savefig() for matplotlib charts. The sandbox is reused across calls within the same conversation: variables, imports, and any files you write outside /home/user/output persist between calls, so build on earlier results instead of recomputing or re-downloading them. /home/user/output is cleared at the start of every call, so write the files you want returned in the same call that produces them.';

  inputSchema = CodeInterpreterInputZodSchema;

  constructor(
    private readonly codeInterpreterService: CodeInterpreterService,
    private readonly fileStorageService: FileStorageService,
    private readonly fileService: FileService,
    private readonly fileUrlService: FileUrlService,
    private readonly applicationService: ApplicationService,
    private readonly secureHttpClientService: SecureHttpClientService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly applicationTokenService: ApplicationTokenService,
    private readonly usageQuotaAdmissionService: UsageQuotaAdmissionService,
    private readonly usageLimitQuotaService: UsageLimitQuotaService,
  ) {}

  private buildExecutionState(
    executionId: string,
    state: CodeExecutionState,
    code: string,
    stdout: string,
    stderr: string,
    files: CodeExecutionFile[],
    extras?: { exitCode?: number; executionTimeMs?: number; error?: string },
  ): CodeExecutionData {
    return {
      executionId,
      state,
      code,
      language: 'python',
      stdout,
      stderr,
      files,
      ...extras,
    };
  }

  async execute(
    parameters: ToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    const { workspaceId, threadId, onCodeExecutionUpdate } = context;
    const { code, files } = parameters as CodeInterpreterInput;
    const authContext = workspaceAuthContextStorage.getStore();
    const spenders = buildCodeInterpreterSpenders({
      agentId: context.agentId,
      userWorkspaceId: context.userWorkspaceId,
      authContext,
    });

    const usageRefusal = await this.usageQuotaAdmissionService.findUsageRefusal(
      {
        workspaceId,
        resourceType: UsageResourceType.AI,
        operationType: UsageOperationType.CODE_EXECUTION,
        spenders,
      },
    );

    if (isDefined(usageRefusal)) {
      return {
        success: false,
        message: 'Code interpreter is unavailable',
        error: buildUsageRefusalException({ usageRefusal, workspaceId })
          .message,
      };
    }

    const executionId = v4();
    const startTime = Date.now();

    let accumulatedStdout = '';
    let accumulatedStderr = '';
    const streamedFiles: CodeExecutionFile[] = [];
    let pendingRunningUpdate: NodeJS.Timeout | undefined;
    let runDurationMs: number | undefined;

    // Each update carries the full output and is stored as a Redis stream chunk.
    const scheduleRunningUpdate = () => {
      if (isDefined(pendingRunningUpdate)) {
        return;
      }

      pendingRunningUpdate = setTimeout(() => {
        pendingRunningUpdate = undefined;
        onCodeExecutionUpdate?.(
          this.buildExecutionState(
            executionId,
            'running',
            code,
            accumulatedStdout,
            accumulatedStderr,
            streamedFiles,
          ),
        );
      }, CODE_INTERPRETER_UPDATE_INTERVAL_MS);
    };

    onCodeExecutionUpdate?.(
      this.buildExecutionState(executionId, 'pending', code, '', '', []),
    );

    try {
      const { inputFiles, undeliveredFilenames } =
        await this.downloadInputFiles({ files, workspaceId });

      this.logger.log(
        `Executing code interpreter with ${inputFiles.length} input files`,
      );

      onCodeExecutionUpdate?.(
        this.buildExecutionState(executionId, 'running', code, '', '', []),
      );

      const serverUrl = this.twentyConfigService.get('SERVER_URL');
      const sandboxPrincipal = await this.resolveSandboxPrincipal(authContext);
      const sandboxToken = isDefined(sandboxPrincipal)
        ? await this.generateSandboxToken({
            ...sandboxPrincipal,
            agentId: context.agentId,
          })
        : undefined;

      this.logger.debug(
        `MCP session: workspaceId=${workspaceId}, applicationId=${sandboxPrincipal?.applicationId}, userWorkspaceId=${sandboxPrincipal?.userWorkspaceId}, serverUrl=${serverUrl}`,
      );

      const codeWithHelper = TWENTY_MCP_HELPER + '\n\n' + code;

      const result = await this.codeInterpreterService.execute(
        codeWithHelper,
        inputFiles,
        {
          env: {
            TWENTY_SERVER_URL: serverUrl,
            ...(isDefined(sandboxToken)
              ? { TWENTY_API_TOKEN: sandboxToken }
              : {}),
          },
          sessionId: threadId ? `${workspaceId}:${threadId}` : undefined,
          actorKey: `${sandboxPrincipal?.userWorkspaceId ?? 'anonymous'}:${sandboxPrincipal?.applicationId ?? 'none'}`,
        },
        {
          onStdout: (line) => {
            if (
              accumulatedStdout.length <= CODE_INTERPRETER_MAX_OUTPUT_LENGTH
            ) {
              accumulatedStdout = truncateCodeInterpreterOutput(
                accumulatedStdout + line + '\n',
              );
              scheduleRunningUpdate();
            }
          },
          onStderr: (line) => {
            if (
              accumulatedStderr.length <= CODE_INTERPRETER_MAX_OUTPUT_LENGTH
            ) {
              accumulatedStderr = truncateCodeInterpreterOutput(
                accumulatedStderr + line + '\n',
              );
              scheduleRunningUpdate();
            }
          },
          onRunEnd: (durationMs) => {
            runDurationMs = durationMs;
          },
          onResult: async (outputFile: OutputFile) => {
            const uploadedFile = await this.uploadSingleFile(
              outputFile,
              workspaceId,
              executionId,
            );

            if (uploadedFile) {
              streamedFiles.push(uploadedFile);
              scheduleRunningUpdate();
            }
          },
        },
      );

      this.logger.debug(
        `Execution result: exitCode=${result.exitCode}, stdout length=${result.stdout.length}, stderr length=${result.stderr.length}`,
      );

      const allOutputFileUrls = await this.uploadOutputFiles(
        result.files,
        workspaceId,
        executionId,
        streamedFiles,
      );

      const executionTimeMs = Date.now() - startTime;
      const finalState = result.exitCode === 0 ? 'completed' : 'error';

      onCodeExecutionUpdate?.(
        this.buildExecutionState(
          executionId,
          finalState,
          code,
          result.stdout || accumulatedStdout,
          result.stderr || accumulatedStderr,
          allOutputFileUrls,
          {
            exitCode: result.exitCode,
            executionTimeMs,
            error: result.error,
          },
        ),
      );

      const output = {
        success: result.exitCode === 0,
        message:
          result.exitCode === 0
            ? 'Code executed successfully'
            : 'Code execution failed',
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
        files: allOutputFileUrls,
        error: result.error,
        warnings: undeliveredFilenames.map(
          (filename) =>
            `${filename} could not be loaded into the sandbox and is missing from /home/user/`,
        ),
      };

      return output;
    } catch (error) {
      this.logger.error('Code interpreter execution failed', error);

      const executionTimeMs = Date.now() - startTime;
      const errorMessage =
        error instanceof Error
          ? error.message
          : `Unexpected error: ${String(error)}`;

      onCodeExecutionUpdate?.(
        this.buildExecutionState(
          executionId,
          'error',
          code,
          accumulatedStdout,
          accumulatedStderr,
          streamedFiles,
          { executionTimeMs, error: errorMessage },
        ),
      );

      return {
        success: false,
        message: 'Code interpreter execution failed',
        error: errorMessage,
      };
    } finally {
      clearTimeout(pendingRunningUpdate);

      if (isDefined(runDurationMs)) {
        await this.chargeRun({
          workspaceId,
          spenders,
          durationMs: runDurationMs,
        });
      }
    }
  }

  private async chargeRun({
    workspaceId,
    spenders,
    durationMs,
  }: {
    workspaceId: string;
    spenders: UsageSpenders;
    durationMs: number;
  }): Promise<void> {
    try {
      await this.usageLimitQuotaService.charge({
        workspaceId,
        events: buildCodeExecutionUsage({
          durationMs,
          isBillingExempt: false,
          resourceType: UsageResourceType.AI,
          resourceId: spenders.agentId ?? null,
          spenders,
        }),
      });
    } catch (error) {
      this.logger.error(
        `Failed to charge a code interpreter run for workspace ${workspaceId}`,
        error,
      );
    }
  }

  private async downloadInputFiles({
    files = [],
    workspaceId,
  }: {
    files?: CodeInterpreterFileInput[];
    workspaceId: string;
  }): Promise<{ inputFiles: InputFile[]; undeliveredFilenames: string[] }> {
    const inputFiles: InputFile[] = [];
    const undeliveredFilenames: string[] = [];

    for (const file of files) {
      const inputFile = await this.readInputFile({ file, workspaceId });

      if (isDefined(inputFile)) {
        inputFiles.push(inputFile);
      } else {
        undeliveredFilenames.push(file.filename);
      }
    }

    return { inputFiles, undeliveredFilenames };
  }

  private async readInputFile({
    file,
    workspaceId,
  }: {
    file: CodeInterpreterFileInput;
    workspaceId: string;
  }): Promise<InputFile | null> {
    try {
      const storedFile = await this.findStoredInputFile({ file, workspaceId });

      if (!isDefined(storedFile)) {
        return null;
      }

      const fileContent = await this.fileService.getFileStream({
        file: storedFile,
        workspaceId,
      });

      if (!isDefined(fileContent)) {
        return null;
      }

      return {
        filename: file.filename,
        content: await streamToBuffer(
          fileContent.stream,
          CODE_INTERPRETER_MAX_INPUT_FILE_SIZE_BYTES,
        ),
        mimeType: fileContent.mimeType,
      };
    } catch (error) {
      this.logger.warn(
        `Failed to resolve file ${file.filename} in workspace ${workspaceId}`,
        error,
      );

      return null;
    }
  }

  private async findStoredInputFile({
    file,
    workspaceId,
  }: {
    file: CodeInterpreterFileInput;
    workspaceId: string;
  }): Promise<FileEntity | null> {
    if (isDefined(file.url)) {
      return this.fileService.getFileBySignedUrl({
        fileUrl: file.url,
        workspaceId,
      });
    }

    if (!isDefined(file.fileId)) {
      return null;
    }

    return this.fileService.getFileById({
      fileId: file.fileId,
      workspaceId,
      allowedFileFolders: [FileFolder.AgentChat],
    });
  }

  private async resolveSandboxPrincipal(
    authContext: WorkspaceAuthContext | undefined,
  ): Promise<SandboxPrincipal | undefined> {
    if (!isDefined(authContext)) {
      return undefined;
    }

    const workspaceId = authContext.workspace.id;
    const limits = getAuthContextLimits(authContext);

    if (isApplicationAuthContext(authContext)) {
      return {
        workspaceId,
        applicationId: authContext.application.id,
        limits,
      };
    }

    if (!isUserAuthContext(authContext)) {
      return undefined;
    }

    const applicationId =
      authContext.application?.id ??
      (await this.findWorkspaceCustomApplicationId(workspaceId));

    return {
      workspaceId,
      applicationId,
      userId: authContext.user.id,
      userWorkspaceId: authContext.userWorkspaceId,
      limits,
    };
  }

  private async findWorkspaceCustomApplicationId(
    workspaceId: string,
  ): Promise<string> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    return workspaceCustomFlatApplication.id;
  }

  private async generateSandboxToken(
    sandboxPrincipal: SandboxPrincipal & { agentId?: string },
  ): Promise<string> {
    const { token } =
      await this.applicationTokenService.generateApplicationAccessToken({
        ...sandboxPrincipal,
        expiresIn: '5m',
      });

    return token;
  }

  private async uploadSingleFile(
    file: OutputFile,
    workspaceId: string,
    executionId: string,
  ): Promise<CodeExecutionFile | null> {
    const sanitizedFilename = path.basename(file.filename);

    try {
      const { workspaceCustomFlatApplication } =
        await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
          { workspaceId },
        );

      const fileId = v4();
      const resourcePath = `code-interpreter/${executionId}/${fileId}-${sanitizedFilename}`;

      const savedFile = await this.fileStorageService.writeFile({
        sourceFile: file.content,
        fileFolder: FileFolder.AgentChat,
        applicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        workspaceId,
        resourcePath,
        fileId,
        settings: {
          isTemporaryFile: false,
          toDelete: false,
        },
      });

      const signedUrl = await this.fileUrlService.signFileByIdUrl({
        fileId: savedFile.id,
        workspaceId,
        fileFolder: FileFolder.AgentChat,
      });

      return {
        fileId: savedFile.id,
        filename: sanitizedFilename,
        url: signedUrl,
        mimeType: file.mimeType,
      };
    } catch (error) {
      this.logger.warn(`Failed to upload output file ${file.filename}`, error);

      return null;
    }
  }

  private async uploadOutputFiles(
    files: OutputFile[],
    workspaceId: string,
    executionId: string,
    alreadyUploadedFiles: CodeExecutionFile[],
  ): Promise<CodeExecutionFile[]> {
    const outputFileUrls: CodeExecutionFile[] = [...alreadyUploadedFiles];
    const uploadedFilenames = new Set(
      alreadyUploadedFiles.map((uploadedFile) => uploadedFile.filename),
    );

    for (const file of files) {
      const sanitizedFilename = path.basename(file.filename);

      if (uploadedFilenames.has(sanitizedFilename)) {
        continue;
      }

      const uploadedFile = await this.uploadSingleFile(
        file,
        workspaceId,
        executionId,
      );

      if (uploadedFile) {
        outputFileUrls.push(uploadedFile);
      }
    }

    return outputFileUrls;
  }
}
