import { getToolFrontComponentsWithoutApprovalCard } from '@/application/utils/getToolFrontComponentsWithoutApprovalCard';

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
