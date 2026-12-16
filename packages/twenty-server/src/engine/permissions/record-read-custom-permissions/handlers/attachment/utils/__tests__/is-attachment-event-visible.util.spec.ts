import { isAttachmentEventVisible } from 'src/engine/permissions/record-read-custom-permissions/handlers/attachment/utils/is-attachment-event-visible.util';

const fullyVisibleMessageIds = new Set(['shared-message']);

describe('isAttachmentEventVisible', () => {
  it.each([
    { targetMessageIds: [null], expected: true },
    { targetMessageIds: ['shared-message'], expected: true },
    { targetMessageIds: ['restricted-message'], expected: false },
    { targetMessageIds: ['restricted-message', null], expected: false },
    { targetMessageIds: [null, 'restricted-message'], expected: false },
    { targetMessageIds: [undefined], expected: false },
  ])(
    'should return $expected for targets $targetMessageIds',
    ({ targetMessageIds, expected }) => {
      expect(
        isAttachmentEventVisible({ targetMessageIds, fullyVisibleMessageIds }),
      ).toBe(expected);
    },
  );
});
