import { InboxThreadConversationType, ToolCategory } from 'twenty-shared/ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import {
  FeatureFlagKey,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type AvatarFieldInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/avatar-field-input.type';
import { filesFieldSchema } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-files-field-or-throw.util';
import { CommonUpdateOneQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-update-one-query-runner.service';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { SHARED_VALUE_JSON_SCHEMAS } from 'src/engine/core-modules/record-crud/json-schemas/shared-value-definitions.json-schema';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { removeUndefinedFromRecord } from 'src/engine/core-modules/record-crud/utils/remove-undefined-from-record.util';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { RecordFilesResolverService } from 'src/engine/core-modules/tool-provider/services/record-files-resolver.service';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';

const FAILURE_MESSAGE = 'Failed to update inbox thread';

const avatarSubFieldInputSchema = z.string().nullable().optional();

// Only the shape is checked here: the record update owns the Avatar rules
const avatarInputSchema = z
  .strictObject({
    iconName: avatarSubFieldInputSchema,
    iconColor: avatarSubFieldInputSchema,
    emoji: avatarSubFieldInputSchema,
    backgroundColor: avatarSubFieldInputSchema,
    files: filesFieldSchema.nullable().optional(),
  })
  .meta(
    SHARED_VALUE_JSON_SCHEMAS.AvatarValue,
  ) satisfies z.ZodType<AvatarFieldInput>;

const updateInboxThreadInputSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe(
      'Id of the inbox thread to update. Leave it out to update the conversation this call is made from.',
    ),
  title: z.string().trim().min(1).optional().describe('New title'),
  avatar: avatarInputSchema.optional(),
});

@DefineTool({
  name: 'update_inbox_thread',
  isDestructive: true,
  category: ToolCategory.INBOX_CHANNEL,
  accessPolicy: {
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: { withUser: true, withoutUser: false },
      application: { withUser: true, withoutUser: false },
    },
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
    requiredPermissionFlags: [PermissionFlagType.AI],
  },
  description:
    'Rename an inbox thread or set its picture, shown wherever the thread is listed: an icon, ' +
    'an emoji or an image, passed as avatar. Only the title and the avatar can change, on a ' +
    'thread the caller can edit, and only what is passed changes. A direct message has no title ' +
    'to change. This is the only tool that writes an inbox thread: the record tools read inbox ' +
    'threads but cannot update them.',
})
export class UpdateInboxThreadTool extends BaseTool<
  typeof updateInboxThreadInputSchema
> {
  readonly inputSchema = updateInboxThreadInputSchema;

  constructor(
    private readonly sharingService: InboxSharingService,
    private readonly recordFilesResolverService: RecordFilesResolverService,
    private readonly commonApiContextBuilder: CommonApiContextBuilderService,
    private readonly commonUpdateOneRunner: CommonUpdateOneQueryRunnerService,
  ) {
    super();
  }

  async execute({
    input: { id, title, avatar },
    context: { workspaceId, threadId: callerThreadId, authContext },
  }: ToolExecuteArgs<
    typeof updateInboxThreadInputSchema
  >): Promise<ToolOutput> {
    if (!isDefined(authContext) || !isUserAuthContext(authContext)) {
      return {
        success: false,
        message: FAILURE_MESSAGE,
        error: 'An inbox thread is updated for a workspace member.',
      };
    }

    const threadId = id ?? callerThreadId;

    if (!isDefined(threadId)) {
      return {
        success: false,
        message: FAILURE_MESSAGE,
        error: 'Pass the id of the inbox thread to update.',
      };
    }

    const changes = removeUndefinedFromRecord({ title, avatar });

    if (Object.keys(changes).length === 0) {
      return {
        success: false,
        message: FAILURE_MESSAGE,
        error: 'Pass a title, an avatar or both.',
      };
    }

    try {
      const { conversationType } =
        await this.sharingService.getCallerWritableThreadOrThrow({
          authContext,
          threadId,
        });

      if (
        isDefined(title) &&
        conversationType === InboxThreadConversationType.DIRECT_MESSAGE
      ) {
        return {
          success: false,
          message: FAILURE_MESSAGE,
          error:
            'A direct message is named after its members and has no title to change.',
        };
      }

      const {
        records: [data],
        notes,
      } = await this.recordFilesResolverService.resolveRecordsInput({
        objectNameSingular: StandardObjectNameSingular.InboxThread,
        records: [changes],
        workspaceId,
      });
      const { queryRunnerContext, selectedFields } =
        await this.commonApiContextBuilder.build({
          authContext,
          objectName: StandardObjectNameSingular.InboxThread,
        });
      const { results: thread } = await this.commonUpdateOneRunner.execute(
        { id: threadId, data, selectedFields },
        queryRunnerContext,
      );

      return {
        success: true,
        message: ['Inbox thread updated.', ...notes].join(' '),
        result: { id: threadId, title: thread.title, avatar: thread.avatar },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        message: `${FAILURE_MESSAGE}: ${message}`,
        error: message,
      };
    }
  }
}
