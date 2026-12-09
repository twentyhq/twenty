import { type Manifest } from 'twenty-shared/application';

import { assertToolFrontComponentsUseApprovalCardOrThrow } from 'src/engine/core-modules/application/application-install/utils/assert-tool-front-components-use-approval-card.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';

const buildManifest = (
  frontComponent: Pick<
    Manifest['frontComponents'][number],
    'usesToolCallApproval' | 'usesApprovalCard'
  >,
) =>
  ({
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
  }) as Pick<Manifest, 'logicFunctions' | 'frontComponents'>;

describe('assertToolFrontComponentsUseApprovalCardOrThrow', () => {
  it('rejects a package whose tool front component answers approvals without ApprovalCard', () => {
    expect(() =>
      assertToolFrontComponentsUseApprovalCardOrThrow({
        manifest: buildManifest({
          usesToolCallApproval: true,
          usesApprovalCard: false,
        }),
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
      'uses ApprovalCard',
      { usesToolCallApproval: true, usesApprovalCard: true },
    ],
    [
      'only displays the call',
      { usesToolCallApproval: false, usesApprovalCard: false },
    ],
    ['was built before the flags existed', {}],
  ])('accepts a package whose tool front component %s', (_case, flags) => {
    expect(() =>
      assertToolFrontComponentsUseApprovalCardOrThrow({
        manifest: buildManifest(flags),
      }),
    ).not.toThrow();
  });
});
