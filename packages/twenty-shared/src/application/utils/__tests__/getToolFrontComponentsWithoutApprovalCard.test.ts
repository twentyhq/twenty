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
  it('lists the front component of a tool that answers approvals without ApprovalCard', () => {
    expect(
      getToolFrontComponentsWithoutApprovalCard({
        manifest: buildManifest({
          usesToolCallApproval: true,
          usesApprovalCard: false,
        }),
      }),
    ).toEqual([
      {
        logicFunctionUniversalIdentifier: 'tool-id',
        logicFunctionName: 'book-meeting',
        frontComponentUniversalIdentifier: 'front-component-id',
        frontComponentName: 'BookMeetingCard',
      },
    ]);
  });

  it.each([
    [
      'uses ApprovalCard',
      { usesToolCallApproval: true, usesApprovalCard: true },
    ],
    [
      'only displays the call',
      { usesToolCallApproval: false, usesApprovalCard: false },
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
  it('names the tool, the front component and the expected import', () => {
    expect(
      formatToolFrontComponentWithoutApprovalCard({
        logicFunctionUniversalIdentifier: 'tool-id',
        logicFunctionName: 'book-meeting',
        frontComponentUniversalIdentifier: 'front-component-id',
        frontComponentName: 'BookMeetingCard',
      }),
    ).toBe(
      'Front component "BookMeetingCard" (front-component-id) answers the approvals of tool "book-meeting" with useToolCallApproval but does not use ApprovalCard from twenty-ui/components/feedback. Draw the approval with an ApprovalCard.',
    );
  });
});
