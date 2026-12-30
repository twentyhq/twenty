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
  it('follows the member preference when the object is not loaded', () => {
    expect(
      resolve({
        objectOpenRecordIn: undefined,
        openRecordInPreference: OpenRecordIn.SPLIT_VIEW,
      }),
    ).toBe(OpenRecordIn.SPLIT_VIEW);
  });

  describe('when the object leaves the choice to the member', () => {
    it.each(Object.values(OpenRecordIn))(
      'follows the member preference (%s)',
      (openRecordInPreference) => {
        expect(resolve({ openRecordInPreference })).toBe(
          openRecordInPreference,
        );
      },
    );
  });

  describe('when the object pins a destination', () => {
    it.each([
      [ObjectOpenRecordIn.SIDE_PANEL, OpenRecordIn.SIDE_PANEL],
      [ObjectOpenRecordIn.RECORD_PAGE, OpenRecordIn.RECORD_PAGE],
      [ObjectOpenRecordIn.SPLIT_VIEW, OpenRecordIn.SPLIT_VIEW],
    ])(
      'ignores the member preference (%s)',
      (objectOpenRecordIn, expectedOpenRecordIn) => {
        const otherPreference =
          expectedOpenRecordIn === OpenRecordIn.SIDE_PANEL
            ? OpenRecordIn.RECORD_PAGE
            : OpenRecordIn.SIDE_PANEL;

        expect(
          resolve({
            objectOpenRecordIn,
            openRecordInPreference: otherPreference,
          }),
        ).toBe(expectedOpenRecordIn);
      },
    );
  });

  describe('when the record opens beside the current page', () => {
    it.each([
      [ObjectOpenRecordIn.USER_CHOICE, OpenRecordIn.SIDE_PANEL],
      [ObjectOpenRecordIn.USER_CHOICE, OpenRecordIn.RECORD_PAGE],
      [ObjectOpenRecordIn.SIDE_PANEL, OpenRecordIn.SIDE_PANEL],
      [ObjectOpenRecordIn.SPLIT_VIEW, OpenRecordIn.RECORD_PAGE],
    ])(
      'opens in split view whatever the member prefers (%s, %s)',
      (objectOpenRecordIn, openRecordInPreference) => {
        expect(
          resolve({
            objectOpenRecordIn,
            openRecordInPreference,
            shouldOpenBesideCurrentPage: true,
          }),
        ).toBe(OpenRecordIn.SPLIT_VIEW);
      },
    );

    it('keeps the record page when the object pins it', () => {
      expect(
        resolve({
          objectOpenRecordIn: ObjectOpenRecordIn.RECORD_PAGE,
          openRecordInPreference: OpenRecordIn.SPLIT_VIEW,
          shouldOpenBesideCurrentPage: true,
        }),
      ).toBe(OpenRecordIn.RECORD_PAGE);
    });

    it('falls back to the record page on mobile', () => {
      expect(
        resolve({ shouldOpenBesideCurrentPage: true, isMobile: true }),
      ).toBe(OpenRecordIn.RECORD_PAGE);
    });
  });

  describe('on mobile', () => {
    it.each([
      ObjectOpenRecordIn.SIDE_PANEL,
      ObjectOpenRecordIn.SPLIT_VIEW,
      ObjectOpenRecordIn.USER_CHOICE,
    ])('falls back to the record page (%s)', (objectOpenRecordIn) => {
      expect(
        resolve({
          objectOpenRecordIn,
          openRecordInPreference: OpenRecordIn.SPLIT_VIEW,
          isMobile: true,
        }),
      ).toBe(OpenRecordIn.RECORD_PAGE);
    });
  });
});
