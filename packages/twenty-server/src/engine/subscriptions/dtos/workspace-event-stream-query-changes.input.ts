import { Field, InputType, OmitType } from '@nestjs/graphql';

import { ArrayMaxSize } from 'class-validator';
import { BACKEND_BATCH_REQUEST_MAX_COUNT } from 'twenty-shared/constants';

import { AddQuerySubscriptionInput } from 'src/engine/subscriptions/dtos/add-query-subscription.input';

@InputType()
export class WorkspaceEventStreamQueryInput extends OmitType(
  AddQuerySubscriptionInput,
  ['eventStreamId'] as const,
) {}

@InputType()
export class WorkspaceEventStreamQueryChangesInput {
  @Field()
  eventStreamId: string;

  @Field(() => [WorkspaceEventStreamQueryInput])
  @ArrayMaxSize(BACKEND_BATCH_REQUEST_MAX_COUNT)
  queriesToAdd: WorkspaceEventStreamQueryInput[];

  @Field(() => [String])
  @ArrayMaxSize(BACKEND_BATCH_REQUEST_MAX_COUNT)
  queryIdsToRemove: string[];
}
