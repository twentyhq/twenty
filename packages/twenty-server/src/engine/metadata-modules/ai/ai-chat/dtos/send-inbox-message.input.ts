import { Field, InputType } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import {
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateIf,
} from 'class-validator';
import { isDefined } from 'twenty-shared/utils';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType('SendInboxMessageInput')
export class SendInboxMessageInputDTO {
  // Optional once a channel is named, since the channel's members read the conversation
  @ValidateIf(
    (
      input: Pick<
        SendInboxMessageInputDTO,
        'workspaceMemberIds' | 'inboxChannelUniversalIdentifier'
      >,
    ) =>
      isDefined(input.workspaceMemberIds) ||
      !isDefined(input.inboxChannelUniversalIdentifier),
  )
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID(undefined, { each: true })
  @Field(() => [UUIDScalarType], { nullable: true })
  workspaceMemberIds?: string[];

  @IsOptional()
  @IsUUID()
  @Field(() => UUIDScalarType, { nullable: true })
  inboxChannelUniversalIdentifier?: string;

  @IsOptional()
  @IsUUID()
  @Field(() => UUIDScalarType, { nullable: true })
  assigneeWorkspaceMemberId?: string;

  @IsString()
  @IsNotEmpty()
  @Field()
  threadKey: string;

  @IsString()
  @IsNotEmpty()
  @Field()
  idempotencyKey: string;

  @IsString()
  @IsNotEmpty()
  @Field()
  title: string;

  @IsString()
  @IsNotEmpty()
  @Field()
  text: string;

  @IsOptional()
  @Field(() => GraphQLJSON, {
    nullable: true,
    deprecationReason: 'Use toolCalls instead.',
  })
  toolCall?: unknown;

  @IsOptional()
  @Field(() => [GraphQLJSON], { nullable: true })
  toolCalls?: unknown[];
}
