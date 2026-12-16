import { describe, expect, it } from 'vitest';

import { buildInstagramChatSubject } from 'src/logic-functions/utils/build-instagram-chat-subject.util';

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

describe('buildInstagramChatSubject', () => {
  it('uses the other person in a one-to-one chat', () => {
    expect(
      buildInstagramChatSubject({
        id: 'chat',
        name: 'ignored',
        is_group: false,
        is_1to1: true,
        user: buildUser('Daphné Müller'),
      }),
    ).toBe('Daphné Müller');
  });

  it('uses the name Instagram gives a group', () => {
    expect(
      buildInstagramChatSubject(
        buildGroup({ names: ['Ada', 'Bob'], name: ' Q4 hiring ' }),
      ),
    ).toBe('Q4 hiring');
  });

  it('lists the members of an unnamed group', () => {
    expect(
      buildInstagramChatSubject(buildGroup({ names: ['Ada', 'Bob'] })),
    ).toBe('Ada, Bob');
    expect(
      buildInstagramChatSubject(
        buildGroup({ names: ['Ada', 'Bob', 'Cleo', 'Dan'] }),
      ),
    ).toBe('Ada, Bob +2');
  });
});
