import { formatToolFrontComponentWithoutApprovalCard } from '@/application/utils/formatToolFrontComponentWithoutApprovalCard';

describe('formatToolFrontComponentWithoutApprovalCard', () => {
  const violation = {
    logicFunctionUniversalIdentifier: 'tool-id',
    logicFunctionName: 'book-meeting',
    frontComponentUniversalIdentifier: 'front-component-id',
    frontComponentName: 'BookMeetingCard',
  };

  it('names the tool, the front component and the missing card', () => {
    expect(
      formatToolFrontComponentWithoutApprovalCard({
        ...violation,
        usesToolCallApproval: true,
        usesApprovalCard: false,
      }),
    ).toBe(
      'Front component "BookMeetingCard" (front-component-id) draws the calls of tool "book-meeting" but does not render an ApprovalCard from twenty-ui/components/feedback. The chat shows it in place of its own approval card, so it must do both.',
    );
  });

  it('names both usages when the component has neither', () => {
    expect(
      formatToolFrontComponentWithoutApprovalCard({
        ...violation,
        usesToolCallApproval: false,
        usesApprovalCard: false,
      }),
    ).toBe(
      'Front component "BookMeetingCard" (front-component-id) draws the calls of tool "book-meeting" but does not call useToolCallApproval() from twenty-sdk/front-component or render an ApprovalCard from twenty-ui/components/feedback. The chat shows it in place of its own approval card, so it must do both.',
    );
  });
});
