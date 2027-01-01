import { getAiChatFollowUpTriggerLabel } from '@/ai-chat/follow-ups/utils/getAiChatFollowUpTriggerLabel';

const getLabel = (
  followUp: Partial<
    Parameters<typeof getAiChatFollowUpTriggerLabel>[0]['followUp']
  >,
) =>
  getAiChatFollowUpTriggerLabel({
    followUp: {
      cronPattern: null,
      recordEventName: null,
      appEventLabel: null,
      appEventApplicationName: null,
      ...followUp,
    },
    objectMetadataItems: [
      { nameSingular: 'opportunity', labelPlural: 'Opportunities' },
    ],
    use24HourTimeFormat: true,
  });

describe('getAiChatFollowUpTriggerLabel', () => {
  it.each([
    [
      'the object and its change',
      { recordEventName: 'opportunity.updated' },
      'Opportunities · Record is updated',
    ],
    [
      'the name of an object that no longer exists',
      { recordEventName: 'deal.created' },
      'deal · Record is created',
    ],
    [
      'the application and its event',
      {
        appEventLabel: 'Message received',
        appEventApplicationName: 'LinkedIn',
      },
      'LinkedIn · Message received',
    ],
    [
      'the event alone when its application is unknown',
      { appEventLabel: 'Message received' },
      'Message received',
    ],
    [
      'a pattern that cannot be described',
      { cronPattern: 'not a pattern' },
      'not a pattern',
    ],
    ['nothing for a follow-up that runs once', {}, undefined],
  ])('should give %s', (_, followUp, expectedLabel) => {
    expect(getLabel(followUp)).toBe(expectedLabel);
  });

  it('should describe a repetition', () => {
    expect(getLabel({ cronPattern: '0 9 * * 1' })).toContain('Monday');
  });
});
