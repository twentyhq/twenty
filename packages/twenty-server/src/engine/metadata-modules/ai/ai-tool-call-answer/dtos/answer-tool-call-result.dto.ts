import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('AnswerToolCallResult')
export class AnswerToolCallResultDTO {
  @Field(() => String, {
    nullable: true,
    deprecationReason:
      'Always null: the reply that follows an answer is started by the server.',
  })
  streamId: string | null;
}
