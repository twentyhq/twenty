import { type ToolCategory } from 'twenty-shared/ai';

import { type GenerateDescriptorOptions } from 'src/engine/core-modules/tool-provider/interfaces/generate-descriptor-options.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export type ToolProviderExecuteArgs = {
  descriptor: ToolIndexEntry;
  args: Record<string, unknown>;
  context: ToolContext;
};

export interface ToolProvider {
  readonly category: ToolCategory;

  isAvailable(context: ToolContext): Promise<boolean>;

  // Answers from the name alone, so a lookup by name loads nothing for the other providers
  canProvideTool(toolName: string): boolean;

  generateDescriptors(
    context: ToolContext,
    options?: GenerateDescriptorOptions,
  ): Promise<(ToolIndexEntry | ToolDescriptor)[]>;

  execute(executeArgs: ToolProviderExecuteArgs): Promise<ToolOutput>;
}
