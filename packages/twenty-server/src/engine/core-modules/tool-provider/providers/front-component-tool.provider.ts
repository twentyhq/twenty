import { Inject, Injectable, Optional } from '@nestjs/common';
import { ToolCategory } from 'twenty-shared/ai';

import { AI_FRONT_COMPONENT_TOOL_SERVICE_TOKEN } from 'src/engine/core-modules/tool-provider/constants/ai-front-component-tool-service.token';
import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import {
  type ToolProvider,
  type ToolProviderExecuteArgs,
} from 'src/engine/core-modules/tool-provider/interfaces/tool-provider.interface';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { executeToolFromToolSet } from 'src/engine/core-modules/tool-provider/utils/execute-tool-from-tool-set.util';
import { toolSetToDescriptors } from 'src/engine/core-modules/tool-provider/utils/tool-set-to-descriptors.util';
import { PUBLISH_FRONT_COMPONENT_TOOL } from 'src/engine/metadata-modules/ai/ai-front-component/constants/publish-front-component-tool.constant';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import type { AiFrontComponentToolService } from 'src/engine/metadata-modules/ai/ai-front-component/tools/services/ai-front-component-tool.service';

@Injectable()
export class FrontComponentToolProvider implements ToolProvider {
  readonly category = ToolCategory.FRONT_COMPONENT;

  constructor(
    @Optional()
    @Inject(AI_FRONT_COMPONENT_TOOL_SERVICE_TOKEN)
    private readonly aiFrontComponentToolService: AiFrontComponentToolService | null,
  ) {}

  async isAvailable(context: ToolContext): Promise<boolean> {
    return Object.keys(await this.buildToolSet(context)).length > 0;
  }

  async generateDescriptors(
    context: ToolContext,
    options?: GenerateDescriptorOptions,
  ): Promise<(ToolIndexEntry | ToolDescriptor)[]> {
    return toolSetToDescriptors(
      await this.buildToolSet(context),
      this.category,
      {
        includeSchemas: options?.includeSchemas ?? true,
        icon: 'IconLayoutGridAdd',
      },
    ).map((descriptor) => {
      if (descriptor.name === PUBLISH_FRONT_COMPONENT_TOOL.name) {
        return {
          ...descriptor,
          approval: PUBLISH_FRONT_COMPONENT_TOOL.approval,
          isDestructive: true,
        };
      }
      return descriptor;
    });
  }

  async execute({
    descriptor: { name: toolName },
    args,
    context,
  }: ToolProviderExecuteArgs): Promise<ToolOutput> {
    return executeToolFromToolSet(
      await this.buildToolSet(context),
      toolName,
      args,
      this.category,
    );
  }

  private async buildToolSet(context: ToolContext) {
    return (
      (await this.aiFrontComponentToolService?.generateTools(context)) ?? {}
    );
  }
}
