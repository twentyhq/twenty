import { GraphQLISODateTime } from '@nestjs/graphql';
import { InboxThreadResolver } from 'src/engine/metadata-modules/ai/ai-chat/resolvers/inbox-thread.resolver';
import { InboxMessageResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/resolvers/inbox-message.resolver';
import { InboxMessagePartResolver } from 'src/engine/metadata-modules/ai/ai-agent-execution/resolvers/inbox-message-part.resolver';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import { type InboxMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message-part.workspace-entity';

const timestamp = '2026-09-27T12:00:00.000Z';

it('serializes native workspace timestamps through the existing GraphQL Date scalar', () => {
  const thread = {
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: timestamp,
  } as InboxThreadWorkspaceEntity;
  const message = {
    createdAt: timestamp,
    processedAt: timestamp,
  } as InboxMessageWorkspaceEntity;
  const part = { createdAt: timestamp } as InboxMessagePartWorkspaceEntity;
  const values = [
    InboxThreadResolver.prototype.createdAt(thread),
    InboxThreadResolver.prototype.updatedAt(thread),
    InboxThreadResolver.prototype.deletedAt(thread),
    InboxMessageResolver.prototype.createdAt(message),
    InboxMessageResolver.prototype.processedAt(message),
    InboxMessagePartResolver.prototype.createdAt(part),
  ];
  expect(values.map((value) => GraphQLISODateTime.serialize(value))).toEqual(
    Array(6).fill(timestamp),
  );
  expect(
    InboxThreadResolver.prototype.deletedAt({
      ...thread,
      deletedAt: null,
      archivedAt: timestamp,
    }),
  ).toBeNull();
  expect(
    InboxMessageResolver.prototype.processedAt({
      ...message,
      processedAt: null,
    }),
  ).toBeNull();
});

it('converts exact stored credit strings to display credits only at the API boundary', () => {
  const thread = {
    totalInputCredits: '12345',
    totalOutputCredits: '67890',
  } as InboxThreadWorkspaceEntity;
  expect(InboxThreadResolver.prototype.totalInputCredits(thread)).toBe(
    0.012345,
  );
  expect(InboxThreadResolver.prototype.totalOutputCredits(thread)).toBe(
    0.06789,
  );
});
