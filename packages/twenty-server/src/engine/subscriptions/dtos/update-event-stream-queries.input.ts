import { Field, InputType } from '@nestjs/graphql';

import { ArrayMaxSize } from 'class-validator';
import GraphQLJSON from 'graphql-type-json';
import { BACKEND_BATCH_REQUEST_MAX_COUNT } from 'twenty-shared/constants';

import { type RecordOrMetadataGqlOperationSignature } from 'src/engine/subscriptions/types/event-stream-data.type';

@InputType()
export class UpdateEventStreamQueryInput {
  @Field()
  queryId: string;

  @Field(() => GraphQLJSON)
  operationSignature: RecordOrMetadataGqlOperationSignature;
}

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
