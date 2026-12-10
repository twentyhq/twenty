import { type FrontComponentManifest } from 'twenty-shared/application';

import { assertToolFrontComponentsUseApprovalCardOrThrow } from 'src/engine/core-modules/application/application-install/utils/assert-tool-front-components-use-approval-card.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';

const buildManifest = (
  frontComponent: Pick<
    FrontComponentManifest,
    'usesToolCallApproval' | 'usesApprovalCard'
  >,
) => ({
  logicFunctions: [
    {
      universalIdentifier: 'tool-id',
      name: 'book-meeting',
      toolTriggerSettings: {
        frontComponentUniversalIdentifier: 'front-component-id',
      },
    },
  ],
  frontComponents: [
    {
      universalIdentifier: 'front-component-id',
      componentName: 'BookMeetingCard',
      ...frontComponent,
    },
  ],
});

describe('assertToolFrontComponentsUseApprovalCardOrThrow', () => {
  it.each([
    [
      'calls useToolCallApproval without rendering ApprovalCard',
      { usesToolCallApproval: true, usesApprovalCard: false },
    ],
    [
      'only displays the call',
      { usesToolCallApproval: false, usesApprovalCard: false },
    ],
  ])('rejects a package whose tool front component %s', (_case, flags) => {
    expect(() =>
      assertToolFrontComponentsUseApprovalCardOrThrow({
        manifest: buildManifest(flags),
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationExceptionCode.INVALID_INPUT,
        message: expect.stringContaining('BookMeetingCard'),
      }),
    );
  });

  it.each([
    [
      'calls useToolCallApproval and renders ApprovalCard',
      { usesToolCallApproval: true, usesApprovalCard: true },
    ],
    ['was built before the flags existed', {}],
  ])('accepts a package whose tool front component %s', (_case, flags) => {
    expect(() =>
      assertToolFrontComponentsUseApprovalCardOrThrow({
        manifest: buildManifest(flags),
      }),
    ).not.toThrow();
  });

  it('accepts a package whose manifest lists no tools or front components', () => {
    expect(() =>
      assertToolFrontComponentsUseApprovalCardOrThrow({
        manifest: {},
      }),
    ).not.toThrow();
  });
});
