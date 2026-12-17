import { findCampaignHtmlVariableProblems } from '@/activities/emails/utils/findCampaignHtmlVariableProblems';

const KNOWN_VARIABLE_NAMES = new Set(['name.firstName', 'fullName']);

describe('findCampaignHtmlVariableProblems', () => {
  it('accepts known variables, with or without a fallback', () => {
    expect(
      findCampaignHtmlVariableProblems({
        html: '<p>Hi {{name.firstName | default: "there"}}, {{ fullName }}</p>',
        knownVariableNames: KNOWN_VARIABLE_NAMES,
      }),
    ).toEqual([]);
  });

  it('marks a variable the campaign cannot fill', () => {
    const html = '<style>{{namedfdsf.firstName}}</style>';

    expect(
      findCampaignHtmlVariableProblems({
        html,
        knownVariableNames: KNOWN_VARIABLE_NAMES,
      }),
    ).toEqual([
      {
        type: 'unknown',
        name: 'namedfdsf.firstName',
        startOffset: 7,
        endOffset: 30,
      },
    ]);
  });

  it('marks a variable written in the wrong format', () => {
    expect(
      findCampaignHtmlVariableProblems({
        html: '<p>{{fullName | upper}} and {{1st}}</p>',
        knownVariableNames: KNOWN_VARIABLE_NAMES,
      }),
    ).toEqual([
      { type: 'malformed', startOffset: 3, endOffset: 23 },
      { type: 'malformed', startOffset: 28, endOffset: 35 },
    ]);
  });

  it('marks braces that never close into a variable', () => {
    expect(
      findCampaignHtmlVariableProblems({
        html: '<p>{{fullName there</p>\n<p>Bye</p>',
        knownVariableNames: KNOWN_VARIABLE_NAMES,
      }),
    ).toEqual([{ type: 'malformed', startOffset: 3, endOffset: 23 }]);

    expect(
      findCampaignHtmlVariableProblems({
        html: '<p>{{ {{fullName}} }}</p>',
        knownVariableNames: KNOWN_VARIABLE_NAMES,
      }),
    ).toEqual([{ type: 'malformed', startOffset: 3, endOffset: 21 }]);
  });
});
