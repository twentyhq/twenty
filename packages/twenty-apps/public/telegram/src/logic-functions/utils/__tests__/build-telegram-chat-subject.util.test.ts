import { describe, expect, it } from 'vitest';

import { buildTelegramChatSubject } from 'src/logic-functions/utils/build-telegram-chat-subject.util';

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

describe('buildTelegramChatSubject', () => {
  it('uses the other person in a one-to-one chat', () => {
    expect(
      buildTelegramChatSubject({
        id: 'chat',
        name: 'ignored',
        is_group: false,
        is_1to1: true,
        user: buildUser('Daphné Müller'),
      }),
    ).toBe('Daphné Müller');
  });

  it('uses the name Telegram gives a group', () => {
    expect(
      buildTelegramChatSubject(
        buildGroup({ names: ['Ada', 'Bob'], name: ' Q4 hiring ' }),
      ),
    ).toBe('Q4 hiring');
  });

  it('lists the members of an unnamed group', () => {
    expect(
      buildTelegramChatSubject(buildGroup({ names: ['Ada', 'Bob'] })),
    ).toBe('Ada, Bob');
    expect(
      buildTelegramChatSubject(
        buildGroup({ names: ['Ada', 'Bob', 'Cleo', 'Dan'] }),
      ),
    ).toBe('Ada, Bob +2');
  });
});
