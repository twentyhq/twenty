import { formatAgentPromptDate } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/format-agent-prompt-date.util';

describe('formatAgentPromptDate', () => {
  it('gives the day the date falls on in the time zone', () => {
    const date = new Date('2026-11-27T01:30:00.000Z');

    expect(formatAgentPromptDate({ date, timeZone: 'UTC' })).toBe(
      'Friday, November 27, 2026',
    );
    expect(
      formatAgentPromptDate({ date, timeZone: 'America/Los_Angeles' }),
    ).toBe('Thursday, November 26, 2026');
  });
});
