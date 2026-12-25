import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { isApplicationInCallingApplicationScope } from 'src/engine/core-modules/application/utils/is-application-in-calling-application-scope.util';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { FRONT_COMPONENT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/front-component/constants/front-component-read-access-policy.constant';
import { FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';

const listFrontComponentsInputSchema = z.strictObject({});

@DefineTool({
  name: 'list_front_components',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: FRONT_COMPONENT_READ_ACCESS_POLICY,
  icon: 'IconLayoutGridAdd',
  isReadOnly: true,
  description:
    'List saved frontend components and the widget surfaces each supports, to place one with place_front_component. Saving a component and placing it are separate actions.',
})
export class ListFrontComponentsTool extends BaseTool<
  typeof listFrontComponentsInputSchema
> {
  readonly inputSchema = listFrontComponentsInputSchema;

  constructor(private readonly frontComponentService: FrontComponentService) {
    super();
  }

  async execute({
    context: { workspaceId, application, authContext },
  }: ToolExecuteArgs<
    typeof listFrontComponentsInputSchema
  >): Promise<ToolOutput> {
    const frontComponents = (
      await this.frontComponentService.findAll(workspaceId)
    )
      .filter((frontComponent) =>
        isApplicationInCallingApplicationScope({
          callingApplication: application,
          applicationId: frontComponent.applicationId,
          operation: 'read',
          workspaceCustomApplicationId:
            authContext?.workspace.workspaceCustomApplicationId,
        }),
      )
      .map(({ id, name, applicationId, isHeadless, widgetAvailability }) => ({
        id,
        name,
        applicationId,
        isHeadless,
        widgetAvailability,
      }));

    return {
      success: true,
      message: `Found ${frontComponents.length} frontend component(s)`,
      result: frontComponents,
    };
  }
}
