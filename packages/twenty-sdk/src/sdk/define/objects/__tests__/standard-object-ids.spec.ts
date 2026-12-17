import {
  STANDARD_OBJECTS,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS as SHARED_PAGE_LAYOUTS,
} from 'twenty-shared/metadata';

import {
  STANDARD_OBJECT,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  STANDARD_PAGE_LAYOUT,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from '@/sdk/define';

describe('inbox identifiers in twenty-sdk/define', () => {
  it('resolves old object and page layout names to their inbox definitions', () => {
    expect(STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS).toBe(STANDARD_OBJECT);
    expect(STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS).toBe(
      STANDARD_PAGE_LAYOUT,
    );
    expect(STANDARD_OBJECT.agentChatThread).toBe(STANDARD_OBJECT.inboxThread);
    expect(STANDARD_OBJECT.agentChatThreadParticipant).toBe(
      STANDARD_OBJECT.inboxThreadParticipant,
    );
    expect(STANDARD_OBJECT.agentChatThreadTarget).toBe(
      STANDARD_OBJECT.inboxThreadTarget,
    );
    expect(STANDARD_OBJECT.agentMessage).toBe(STANDARD_OBJECT.inboxMessage);
    expect(STANDARD_OBJECT.agentMessagePart).toBe(
      STANDARD_OBJECT.inboxMessagePart,
    );
    expect(STANDARD_OBJECT.agentMessageReaction).toBe(
      STANDARD_OBJECT.inboxMessageReaction,
    );
    expect(STANDARD_PAGE_LAYOUT.agentChatThreadRecordPage).toBe(
      STANDARD_PAGE_LAYOUT.inboxThreadRecordPage,
    );
  });

  it('preserves the old relation and index paths on their own objects', () => {
    const { attachment, company, opportunity, person, workspaceMember } =
      STANDARD_OBJECT;

    expect(attachment.fields.targetAgentChatThread).toBe(
      attachment.fields.targetInboxThread,
    );
    expect(attachment.indexes.agentChatThreadIdIndex).toBe(
      attachment.indexes.inboxThreadIdIndex,
    );

    for (const { fields } of [company, opportunity, person]) {
      expect(fields.agentChatThreadTargets).toBe(fields.inboxThreadTargets);
    }

    const { fields } = workspaceMember;

    expect(fields.agentMessages).toBe(fields.inboxMessages);
    expect(fields.agentChatThreads).toBe(fields.inboxThreads);
    expect(fields.agentChatThreadParticipants).toBe(
      fields.inboxThreadParticipants,
    );
    expect(fields.agentMessageReactions).toBe(fields.inboxMessageReactions);
    expect(fields.assignedAgentChatThreads).toBe(fields.assignedInboxThreads);
  });

  it('enumerates only canonical names and keeps aliases local to the SDK', () => {
    expect(STANDARD_OBJECT).toStrictEqual(STANDARD_OBJECTS);
    expect(STANDARD_PAGE_LAYOUT).toStrictEqual(SHARED_PAGE_LAYOUTS);
    expect(STANDARD_OBJECTS).not.toHaveProperty('agentChatThread');
    expect(STANDARD_OBJECTS.workspaceMember.fields).not.toHaveProperty(
      'agentChatThreads',
    );
    expect(SHARED_PAGE_LAYOUTS).not.toHaveProperty('agentChatThreadRecordPage');
  });
});
