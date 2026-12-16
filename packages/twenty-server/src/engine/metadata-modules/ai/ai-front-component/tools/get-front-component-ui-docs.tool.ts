import { readFile } from 'fs/promises';
import { join } from 'path';
import { ToolCategory } from 'twenty-shared/ai';
import { FRONT_COMPONENT_UI_IMPORTS } from 'twenty-shared/front-component-build';
import { z } from 'zod';
import { isDefined } from 'twenty-shared/utils';

import { ASSET_PATH } from 'src/constants/assets-path';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-builder-tool-access-policy.constant';
import { FrontComponentBuilderBaseTool } from 'src/engine/metadata-modules/ai/ai-front-component/tools/front-component-builder-base.tool';

type UiDocumentation = {
  version: string;
  pages: {
    name: string;
    entryPoint?: string;
    content: string;
    api?: unknown;
  }[];
};

let documentation: Promise<UiDocumentation> | undefined;

const getFrontComponentUiDocsInputSchema = z.strictObject({
  names: z
    .array(z.string().min(1))
    .max(5)
    .default([])
    .describe(
      'Component names such as Card, Button and Tabs, or getting-started, theming, icons and accessibility. Request up to five at once.',
    ),
});

@DefineTool({
  name: 'get_front_component_ui_docs',
  category: ToolCategory.FRONT_COMPONENT,
  accessPolicy: FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY,
  icon: 'IconLayoutGridAdd',
  isReadOnly: true,
  description:
    'Read the existing Twenty UI guides and API reference before writing a frontend component. Returns imports, composition rules, examples and props. Omit names to list available documentation. Twenty supplies styles and ThemeProvider for previews and saved components.',
})
export class GetFrontComponentUiDocsTool extends FrontComponentBuilderBaseTool<
  typeof getFrontComponentUiDocsInputSchema
> {
  readonly inputSchema = getFrontComponentUiDocsInputSchema;

  async execute({
    input: { names },
  }: ToolExecuteArgs<
    typeof getFrontComponentUiDocsInputSchema
  >): Promise<ToolOutput> {
    documentation ??= readFile(
      join(
        ASSET_PATH,
        'engine/metadata-modules/ai/ai-front-component/constants/generated/ui-documentation.json',
      ),
      'utf8',
    )
      .then((content): UiDocumentation => JSON.parse(content))
      .catch((error: unknown) => {
        documentation = undefined;
        throw error;
      });
    const loadedDocumentation = await documentation;
    const pages = loadedDocumentation.pages.filter(
      (page) =>
        !isDefined(page.entryPoint) ||
        FRONT_COMPONENT_UI_IMPORTS.includes(page.entryPoint),
    );
    const availableNames = pages.map((page) => page.name);
    const unknownNames = names.filter((name) => !availableNames.includes(name));

    if (unknownNames.length > 0) {
      return {
        success: false,
        message: `Unknown or unsupported UI documentation: ${unknownNames.join(', ')}.`,
        result: { availableNames },
      };
    }

    return {
      success: true,
      message:
        names.length === 0
          ? `${availableNames.length} UI documentation page(s) available.`
          : `Returned ${names.length} UI documentation page(s).`,
      result: {
        version: loadedDocumentation.version,
        ...(names.length === 0
          ? { availableNames }
          : { pages: pages.filter((page) => names.includes(page.name)) }),
      },
    };
  }
}
