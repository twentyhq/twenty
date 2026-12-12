import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';

import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { TOOL_PROVIDERS } from 'src/engine/core-modules/tool-provider/constants/tool-providers.token';
import { DefinedToolRegistryService } from 'src/engine/core-modules/tool-provider/services/defined-tool-registry.service';
import { type ToolProvider } from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { buildToolExecutionFailure } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { buildToolNotAvailableOutput } from 'src/engine/core-modules/tool-provider/utils/build-tool-not-available-output.util';
import { withResolvedToolAuthContext } from 'src/engine/core-modules/tool-provider/utils/with-resolved-tool-auth-context.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class ToolExecutorService {
  constructor(
    @Inject(TOOL_PROVIDERS)
    private readonly providers: ToolProvider[],
    private readonly definedToolRegistryService: DefinedToolRegistryService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  async dispatch(
    descriptor: ToolIndexEntry,
    args: Record<string, unknown> | undefined,
    context: ToolContext,
  ): Promise<ToolOutput> {
    try {
      const executionContext = await (context.resolveExecutionContext?.() ??
        context);

      return await withResolvedToolAuthContext(
        {
          context: executionContext,
          userRepository: this.userRepository,
          workspaceCacheService: this.workspaceCacheService,
        },
        (contextWithAuth) =>
          this.dispatchByExecutionRef(descriptor, args ?? {}, contextWithAuth),
      );
    } catch (error) {
      const { output, shouldCapture } = buildToolExecutionFailure({
        error,
        toolName: descriptor.name,
      });

      if (shouldCapture) {
        this.exceptionHandlerService.captureExceptions([error], {
          workspace: { id: context.workspaceId },
        });
      }

      return output;
    }
  }

  private async dispatchByExecutionRef(
    descriptor: ToolIndexEntry,
    args: Record<string, unknown>,
    context: ToolContext,
  ): Promise<ToolOutput> {
    const definedTool =
      descriptor.executionRef.kind === 'static'
        ? this.definedToolRegistryService.findDefinedTool(
            descriptor.executionRef.toolId,
          )
        : undefined;

    if (isDefined(definedTool)) {
      return this.definedToolRegistryService.execute({
        definedTool,
        args,
        context,
      });
    }

    const provider = this.providers.find(
      (candidate) => candidate.category === descriptor.category,
    );

    if (!provider) {
      throw new Error(
        `No provider registered for category "${descriptor.category}" (tool: ${descriptor.name})`,
      );
    }

    // Defense-in-depth: re-verify at dispatch whatever path the descriptor came from.
    if (!(await provider.isAvailable(context))) {
      return buildToolNotAvailableOutput({ toolName: descriptor.name });
    }

    return provider.execute({ descriptor, args, context });
  }
}
