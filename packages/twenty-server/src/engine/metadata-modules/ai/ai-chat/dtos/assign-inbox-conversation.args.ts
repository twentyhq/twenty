import { ArgsType, Field } from '@nestjs/graphql';

import { IsOptional, IsUUID } from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ArgsType()
export class AssignInboxConversationArgs {
  @IsUUID()
  @Field(() => UUIDScalarType)
  threadId: string;

  @IsOptional()
  @IsUUID()
  @Field(() => UUIDScalarType, { nullable: true })
  assigneeWorkspaceMemberId?: string | null;
}
