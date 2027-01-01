import { expect, it } from 'vitest';

import { buildTwentyTranscript } from 'src/logic-functions/utils/build-twenty-transcript.util';

it('should not name teammates when a transferred call has several', () => {
  const transcript = buildTwentyTranscript({
    utterances: [
      { text: 'Hello', startSeconds: 0, isExternal: false, teammateId: 1 },
      { text: 'Hi', startSeconds: 1, isExternal: true, teammateId: null },
      { text: 'Hello', startSeconds: 2, isExternal: false, teammateId: 2 },
    ],
    externalName: 'Gary Jennings',
    teammateName: 'John Doe',
  });

  expect(transcript.map(({ participant }) => participant.name)).toEqual([
    null,
    'Gary Jennings',
    null,
  ]);
});
