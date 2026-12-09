import {
  formatToolFrontComponentWithoutApprovalCard,
  getToolFrontComponentsWithoutApprovalCard,
} from '@/application/utils/getToolFrontComponentsWithoutApprovalCard';

const buildManifest = ({
  usesToolCallApproval,
  usesApprovalCard,
  frontComponentUniversalIdentifier = 'front-component-id',
}: {
  usesToolCallApproval?: boolean;
  usesApprovalCard?: boolean;
  frontComponentUniversalIdentifier?: string;
}) => ({
  logicFunctions: [
    {
      universalIdentifier: 'tool-id',
      name: 'book-meeting',
      toolTriggerSettings: { frontComponentUniversalIdentifier },
    },
    { universalIdentifier: 'cron-id', name: 'nightly-sync' },
    { universalIdentifier: 'plain-tool-id', toolTriggerSettings: {} },
  ],
  frontComponents: [
    {
      universalIdentifier: 'front-component-id',
      componentName: 'BookMeetingCard',
      usesToolCallApproval,
      usesApprovalCard,
    },
    {
      universalIdentifier: 'widget-id',
      componentName: 'Widget',
      usesToolCallApproval: true,
      usesApprovalCard: false,
    },
  ],
});

describe('getToolFrontComponentsWithoutApprovalCard', () => {
  it.each([
    [
      'calls useToolCallApproval without rendering ApprovalCard',
      { usesToolCallApproval: true, usesApprovalCard: false },
    ],
    [
      'renders ApprovalCard without calling useToolCallApproval',
      { usesToolCallApproval: false, usesApprovalCard: true },
    ],
    [
      'only displays the call',
      { usesToolCallApproval: false, usesApprovalCard: false },
    ],
  ])('lists the front component of a tool when it %s', (_case, flags) => {
    expect(
      getToolFrontComponentsWithoutApprovalCard({
        manifest: buildManifest(flags),
      }),
    ).toEqual([
      {
        logicFunctionUniversalIdentifier: 'tool-id',
        logicFunctionName: 'book-meeting',
        frontComponentUniversalIdentifier: 'front-component-id',
        frontComponentName: 'BookMeetingCard',
        ...flags,
      },
    ]);
  });

  it.each([
    [
      'calls useToolCallApproval and renders ApprovalCard',
      { usesToolCallApproval: true, usesApprovalCard: true },
    ],
    ['was built before the flags existed', {}],
    [
      'is not in the manifest',
      {
        usesToolCallApproval: true,
        usesApprovalCard: false,
        frontComponentUniversalIdentifier: 'gone',
      },
    ],
  ])('lists nothing when the front component %s', (_case, options) => {
    expect(
      getToolFrontComponentsWithoutApprovalCard({
        manifest: buildManifest(options),
      }),
    ).toEqual([]);
  });
});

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
