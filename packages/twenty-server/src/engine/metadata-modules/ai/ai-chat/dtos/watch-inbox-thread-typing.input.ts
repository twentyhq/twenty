import { Field, InputType } from '@nestjs/graphql';

import { ArrayMaxSize, IsArray, IsString, IsUUID } from 'class-validator';
import { INBOX_THREAD_TYPING_WATCHED_THREADS_MAX_COUNT } from 'twenty-shared/ai';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType()
export class WatchInboxThreadTypingInput {
  @IsString()
  @Field()
  eventStreamId: string;

  @IsArray()
  @ArrayMaxSize(INBOX_THREAD_TYPING_WATCHED_THREADS_MAX_COUNT)
  @IsUUID(undefined, { each: true })
  @Field(() => [UUIDScalarType])
  threadIds: string[];
}
