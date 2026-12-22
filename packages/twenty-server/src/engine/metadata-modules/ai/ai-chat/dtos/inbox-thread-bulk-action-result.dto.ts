import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('InboxThreadBulkActionResult')
export class InboxThreadBulkActionResultDTO {
  @Field(() => Int, {
    description: 'Threads skipped among those handled before the response.',
  })
  skippedCount: number;

  @Field({
    description:
      'True when more threads matched than one request handles. A job handles the rest.',
  })
  isContinuingInBackground: boolean;
}
