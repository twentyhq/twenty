import { Field, InputType } from '@nestjs/graphql';

import { UpdateEventStreamQueryInput } from 'src/engine/subscriptions/dtos/update-event-stream-queries.input';

@InputType()
export class AddQuerySubscriptionInput extends UpdateEventStreamQueryInput {
  @Field()
  eventStreamId: string;
}
