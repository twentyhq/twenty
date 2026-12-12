import { ToolCategory } from 'twenty-shared/ai';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewQueryParamsService } from 'src/engine/metadata-modules/view/services/view-query-params.service';
import { ADD_PEOPLE_TO_MESSAGE_LIST_ACCESS_POLICY } from 'src/modules/emailing/constants/add-people-to-message-list-access-policy.constant';
import { ADD_PEOPLE_TO_MESSAGE_LIST_MAX_PERSON_COUNT } from 'src/modules/emailing/constants/add-people-to-message-list-max-person-count.constant';
import { AddPeopleToMessageListJobService } from 'src/modules/emailing/services/add-people-to-message-list-job.service';

const addPeopleToMessageListInputSchema = z.strictObject({
  messageListId: z
    .uuid()
    .describe('The UUID of the messageList record to add people to.'),
  personFilter: z
    .record(z.string(), z.unknown())
    .optional()
    .describe(
      'Which people to add, in the find_records filter syntax on person, e.g. { city: { eq: "Paris" } } or { id: { in: ["<personId>", ...] } } for specific people. Give this or viewId.',
    ),
  viewId: z
    .uuid()
    .optional()
    .describe(
      'Add every person the person view shows, with its filters, like the Add View to List action. Give this or personFilter.',
    ),
});

@DefineTool({
  name: 'add_people_to_message_list',
  category: ToolCategory.ACTION,
  accessPolicy: ADD_PEOPLE_TO_MESSAGE_LIST_ACCESS_POLICY,
  icon: 'IconUserPlus',
  description:
    `Add people to a message list (the audience of email campaigns), like the Add to List action in the app: either the people matching a filter or everyone a person view shows. ` +
    `People already on the list are skipped. Members are added in the background within a few seconds, up to ${ADD_PEOPLE_TO_MESSAGE_LIST_MAX_PERSON_COUNT.toLocaleString('en-US')} people per call; read the messageListMember records to check the result. ` +
    'To remove a member, delete its messageListMember record.',
})
export class AddPeopleToMessageListTool extends BaseTool<
  typeof addPeopleToMessageListInputSchema
> {
  readonly inputSchema = addPeopleToMessageListInputSchema;

  constructor(
    private readonly addPeopleToMessageListJobService: AddPeopleToMessageListJobService,
    private readonly viewQueryParamsService: ViewQueryParamsService,
  ) {
    super();
  }

  async execute({
    input: { messageListId, personFilter, viewId },
    context: { workspaceId, authContext, actorMetadata },
  }: ToolExecuteArgs<
    typeof addPeopleToMessageListInputSchema
  >): Promise<ToolOutput> {
    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Failed to add people to the list',
        error: 'This tool can only run on behalf of a workspace member',
      };
    }

    if (isDefined(personFilter) === isDefined(viewId)) {
      return {
        success: false,
        message: 'Failed to add people to the list',
        error: 'Give exactly one of personFilter or viewId',
      };
    }

    const resolvedPersonFilter = isDefined(viewId)
      ? await this.resolvePersonViewFilter({
          viewId,
          workspaceId,
          currentWorkspaceMemberId:
            actorMetadata?.workspaceMemberId ?? undefined,
        })
      : personFilter;

    if (!isDefined(resolvedPersonFilter)) {
      return {
        success: false,
        message: 'Failed to add people to the list',
        error: `View ${viewId} does not show people`,
      };
    }

    const { jobId } =
      await this.addPeopleToMessageListJobService.triggerAddPeopleToMessageListJob(
        {
          messageListId,
          personFilter: resolvedPersonFilter as Partial<ObjectRecordFilter>,
          authContext,
        },
      );

    return {
      success: true,
      message: 'People are being added to the list in the background',
      result: { messageListId, jobId },
    };
  }

  private async resolvePersonViewFilter({
    viewId,
    workspaceId,
    currentWorkspaceMemberId,
  }: {
    viewId: string;
    workspaceId: string;
    currentWorkspaceMemberId?: string;
  }): Promise<Record<string, unknown> | undefined> {
    const { objectNameSingular, filter } =
      await this.viewQueryParamsService.resolveViewToQueryParams({
        viewId,
        workspaceId,
        currentWorkspaceMemberId,
      });

    return objectNameSingular === StandardObjectNameSingular.Person
      ? filter
      : undefined;
  }
}
