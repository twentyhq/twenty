import { resolveOpenRecordIn } from '@/object-record/record-index/utils/resolveOpenRecordIn';
import { ObjectOpenRecordIn, OpenRecordIn } from 'twenty-shared/types';

const resolve = (
  overrides: Partial<Parameters<typeof resolveOpenRecordIn>[0]>,
) =>
  resolveOpenRecordIn({
    objectOpenRecordIn: ObjectOpenRecordIn.USER_CHOICE,
    openRecordInPreference: OpenRecordIn.RECORD_PAGE,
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
    it.each([OpenRecordIn.RECORD_PAGE, OpenRecordIn.SPLIT_VIEW] as const)(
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
      [
        ObjectOpenRecordIn.RECORD_PAGE,
        OpenRecordIn.SPLIT_VIEW,
        OpenRecordIn.RECORD_PAGE,
      ],
      [
        ObjectOpenRecordIn.SPLIT_VIEW,
        OpenRecordIn.RECORD_PAGE,
        OpenRecordIn.SPLIT_VIEW,
      ],
    ] as const)(
      'ignores the member preference (%s)',
      (objectOpenRecordIn, openRecordInPreference, expectedOpenRecordIn) => {
        expect(resolve({ objectOpenRecordIn, openRecordInPreference })).toBe(
          expectedOpenRecordIn,
        );
      },
    );

    it('opens in split view an object still set to the side panel', () => {
      expect(
        resolve({
          objectOpenRecordIn: ObjectOpenRecordIn.SIDE_PANEL,
          openRecordInPreference: OpenRecordIn.RECORD_PAGE,
        }),
      ).toBe(OpenRecordIn.SPLIT_VIEW);
    });
  });

  describe('when the record opens beside the current page', () => {
    it.each([
      ObjectOpenRecordIn.USER_CHOICE,
      ObjectOpenRecordIn.SIDE_PANEL,
      ObjectOpenRecordIn.SPLIT_VIEW,
    ])(
      'opens in split view when the member prefers the full page (%s)',
      (objectOpenRecordIn) => {
        expect(
          resolve({
            objectOpenRecordIn,
            openRecordInPreference: OpenRecordIn.RECORD_PAGE,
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
