import { assertToolFrontComponentsUseApprovalCardOrThrow } from 'src/engine/core-modules/application/application-install/utils/assert-tool-front-components-use-approval-card.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';

describe('assertToolFrontComponentsUseApprovalCardOrThrow', () => {
  it('rejects a package whose tool front component does not render ApprovalCard', () => {
    expect(() =>
      assertToolFrontComponentsUseApprovalCardOrThrow({
        manifest: {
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
              usesToolCallApproval: true,
              usesApprovalCard: false,
            },
          ],
        },
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationExceptionCode.INVALID_INPUT,
        message: expect.stringContaining('BookMeetingCard'),
      }),
    );
  });
});
