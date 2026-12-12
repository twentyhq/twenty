import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MESSAGE_LIST_DUPLICATE_ACCESS_POLICY } from 'src/modules/emailing/constants/message-list-duplicate-access-policy.constant';
import { type DuplicatedMessageListDTO } from 'src/modules/emailing/dtos/duplicated-message-list.dto';
import { MessageListDuplicationService } from 'src/modules/emailing/services/message-list-duplication.service';

const duplicateMessageListInputSchema = z.strictObject({
  id: z.uuid().describe('The UUID of the messageList record to copy.'),
});

@DefineTool({
  name: 'duplicate_message_list',
  category: ToolCategory.ACTION,
  accessPolicy: MESSAGE_LIST_DUPLICATE_ACCESS_POLICY,
  icon: 'IconCopy',
  description:
    'Copy a message list with all its members, like the Duplicate action in the app. The copy is named "<name> (Copy)"; returns its id and member count.',
})
export class DuplicateMessageListTool extends BaseTool<
  typeof duplicateMessageListInputSchema
> {
  readonly inputSchema = duplicateMessageListInputSchema;

  constructor(
    private readonly messageListDuplicationService: MessageListDuplicationService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { userWorkspaceId, authContext },
  }: ToolExecuteArgs<typeof duplicateMessageListInputSchema>): Promise<
    ToolOutput<DuplicatedMessageListDTO>
  > {
    if (!isDefined(userWorkspaceId) || !isDefined(authContext)) {
      return {
        success: false,
        message: 'Failed to duplicate message list',
        error: 'This tool can only run on behalf of a workspace member',
      };
    }

    const messageList =
      await this.messageListDuplicationService.duplicateMessageList({
        messageListId: id,
        userWorkspaceId,
        authContext,
      });

    return {
      success: true,
      message: `Duplicated the list as "${messageList.name}" with ${messageList.memberCount} member(s)`,
      result: messageList,
    };
  }
}
