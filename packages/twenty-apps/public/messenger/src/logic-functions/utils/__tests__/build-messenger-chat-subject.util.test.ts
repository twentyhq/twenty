import { describe, expect, it } from 'vitest';

import { buildMessengerChatSubject } from 'src/logic-functions/utils/build-messenger-chat-subject.util';

const buildUser = (name: string) => ({ id: name, display_name: name });

const buildGroup = ({
  names,
  name = '',
}: {
  names: string[];
  name?: string;
}) => ({
  id: 'chat',
  name,
  is_group: true,
  is_1to1: false,
  participants: names.map((participantName) => ({
    is_self: false,
    user: buildUser(participantName),
  })),
});

describe('buildMessengerChatSubject', () => {
  it('uses the other person in a one-to-one chat', () => {
    expect(
      buildMessengerChatSubject({
        id: 'chat',
        name: 'ignored',
        is_group: false,
        is_1to1: true,
        user: buildUser('Daphné Müller'),
      }),
    ).toBe('Daphné Müller');
  });

  it('uses the name Messenger gives a group', () => {
    expect(
      buildMessengerChatSubject(
        buildGroup({ names: ['Ada', 'Bob'], name: ' Q4 hiring ' }),
      ),
    ).toBe('Q4 hiring');
  });

  it('lists the members of an unnamed group', () => {
    expect(
      buildMessengerChatSubject(buildGroup({ names: ['Ada', 'Bob'] })),
    ).toBe('Ada, Bob');
    expect(
      buildMessengerChatSubject(
        buildGroup({ names: ['Ada', 'Bob', 'Cleo', 'Dan'] }),
      ),
    ).toBe('Ada, Bob +2');
  });
});
