import { Field, InputType, OmitType } from '@nestjs/graphql';

import { ArrayMaxSize } from 'class-validator';
import { BACKEND_BATCH_REQUEST_MAX_COUNT } from 'twenty-shared/constants';

import { AddQuerySubscriptionInput } from 'src/engine/subscriptions/dtos/add-query-subscription.input';

@InputType()
export class UpdateEventStreamQueryInput extends OmitType(
  AddQuerySubscriptionInput,
  ['eventStreamId'] as const,
) {}

@InputType()
export class UpdateEventStreamQueriesInput {
  @Field()
  eventStreamId: string;

  @Field(() => [UpdateEventStreamQueryInput])
  @ArrayMaxSize(BACKEND_BATCH_REQUEST_MAX_COUNT)
  queriesToAdd: UpdateEventStreamQueryInput[];

  @Field(() => [String])
  @ArrayMaxSize(BACKEND_BATCH_REQUEST_MAX_COUNT)
  queryIdsToRemove: string[];
}
