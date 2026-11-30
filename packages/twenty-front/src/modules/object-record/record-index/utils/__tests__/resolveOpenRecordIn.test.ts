import { resolveOpenRecordIn } from '@/object-record/record-index/utils/resolveOpenRecordIn';
import { ObjectOpenRecordIn, OpenRecordIn } from 'twenty-shared/types';

const resolve = (
  overrides: Partial<Parameters<typeof resolveOpenRecordIn>[0]>,
) =>
  resolveOpenRecordIn({
    objectOpenRecordIn: ObjectOpenRecordIn.USER_CHOICE,
    openRecordInPreference: OpenRecordIn.SIDE_PANEL,
    isMobile: false,
    ...overrides,
  });

describe('resolveOpenRecordIn', () => {
  describe('when the object leaves the choice to the member', () => {
    it('follows a side panel preference', () => {
      expect(resolve({ openRecordInPreference: OpenRecordIn.SIDE_PANEL })).toBe(
        ObjectOpenRecordIn.SIDE_PANEL,
      );
    });

    it('follows a record page preference', () => {
      expect(
        resolve({ openRecordInPreference: OpenRecordIn.RECORD_PAGE }),
      ).toBe(ObjectOpenRecordIn.RECORD_PAGE);
    });
  });

  describe('when the object pins a destination', () => {
    it.each([
      ObjectOpenRecordIn.RECORD_PAGE,
      ObjectOpenRecordIn.SIDE_PANEL,
      ObjectOpenRecordIn.SPLIT_VIEW,
    ])('ignores the member preference (%s)', (objectOpenRecordIn) => {
      expect(
        resolve({
          objectOpenRecordIn,
          openRecordInPreference:
            objectOpenRecordIn === ObjectOpenRecordIn.SIDE_PANEL
              ? OpenRecordIn.RECORD_PAGE
              : OpenRecordIn.SIDE_PANEL,
        }),
      ).toBe(objectOpenRecordIn);
    });
  });

  describe('on mobile', () => {
    it.each([
      ObjectOpenRecordIn.SIDE_PANEL,
      ObjectOpenRecordIn.SPLIT_VIEW,
      ObjectOpenRecordIn.USER_CHOICE,
    ])('falls back to the record page (%s)', (objectOpenRecordIn) => {
      expect(resolve({ objectOpenRecordIn, isMobile: true })).toBe(
        ObjectOpenRecordIn.RECORD_PAGE,
      );
    });
  });
});
