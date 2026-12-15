import { Field, InputType } from '@nestjs/graphql';

import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsUUID } from 'class-validator';
import { AGENT_CHAT_THREAD_PARTICIPANTS_ADD_MAX_COUNT } from 'twenty-shared/ai';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType('AddAgentChatThreadParticipantsInput')
export class AddAgentChatThreadParticipantsInputDTO {
  @IsUUID()
  @Field(() => UUIDScalarType)
  threadId: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(AGENT_CHAT_THREAD_PARTICIPANTS_ADD_MAX_COUNT)
  @IsUUID(undefined, { each: true })
  @Field(() => [UUIDScalarType])
  workspaceMemberIds: string[];
}
