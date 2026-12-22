import { resolveExpectedTarballIntegrityOrThrow } from 'src/engine/core-modules/application/application-registration-version/utils/resolve-expected-tarball-integrity-or-throw.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';

const RECORDED_INTEGRITY = `sha512-${'A'.repeat(86)}==`;
const OTHER_INTEGRITY = `sha512-${'B'.repeat(86)}==`;
const PACKAGE_REFERENCE = '@test/app@1.0.0';

describe('resolveExpectedTarballIntegrityOrThrow', () => {
  it('should expect the recorded integrity when the registry agrees', () => {
    expect(
      resolveExpectedTarballIntegrityOrThrow({
        recordedIntegrity: RECORDED_INTEGRITY,
        registryIntegrity: RECORDED_INTEGRITY,
        packageReference: PACKAGE_REFERENCE,
      }),
    ).toBe(RECORDED_INTEGRITY);
  });

  it('should expect the recorded integrity when the registry gives none', () => {
    expect(
      resolveExpectedTarballIntegrityOrThrow({
        recordedIntegrity: RECORDED_INTEGRITY,
        registryIntegrity: null,
        packageReference: PACKAGE_REFERENCE,
      }),
    ).toBe(RECORDED_INTEGRITY);
  });

  it.each([null, undefined])(
    'should expect the registry integrity when %p is recorded',
    (recordedIntegrity) => {
      expect(
        resolveExpectedTarballIntegrityOrThrow({
          recordedIntegrity,
          registryIntegrity: OTHER_INTEGRITY,
          packageReference: PACKAGE_REFERENCE,
        }),
      ).toBe(OTHER_INTEGRITY);
    },
  );

  it('should throw when the registry announces another integrity than the one recorded', () => {
    expect(() =>
      resolveExpectedTarballIntegrityOrThrow({
        recordedIntegrity: RECORDED_INTEGRITY,
        registryIntegrity: OTHER_INTEGRITY,
        packageReference: PACKAGE_REFERENCE,
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
        message: expect.stringContaining(PACKAGE_REFERENCE),
      }),
    );
  });

  it('should throw when no integrity is known', () => {
    expect(() =>
      resolveExpectedTarballIntegrityOrThrow({
        recordedIntegrity: null,
        registryIntegrity: null,
        packageReference: PACKAGE_REFERENCE,
      }),
    ).toThrow(
      expect.objectContaining({
        code: ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      }),
    );
  });
});
