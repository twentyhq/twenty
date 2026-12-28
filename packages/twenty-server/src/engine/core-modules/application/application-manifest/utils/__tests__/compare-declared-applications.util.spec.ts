import { compareDeclaredApplications } from 'src/engine/core-modules/application/application-manifest/utils/compare-declared-applications.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

const UNIVERSAL_IDENTIFIER = 'e7b1c2d6-0001-4000-a000-000000000001';

const hasExpectedVersion = ({
  installedVersion,
  sourceType = ApplicationRegistrationSourceType.NPM,
  version,
}: {
  installedVersion: string | null;
  sourceType?: ApplicationRegistrationSourceType;
  version?: string;
}) =>
  compareDeclaredApplications({
    declaredApplications: [
      { universalIdentifier: UNIVERSAL_IDENTIFIER, version },
    ],
    flatApplicationMaps: {
      byId: {
        'application-id': {
          id: 'application-id',
          universalIdentifier: UNIVERSAL_IDENTIFIER,
          version: installedVersion,
          sourceType,
        } as FlatApplication,
      },
      idByUniversalIdentifier: { [UNIVERSAL_IDENTIFIER]: 'application-id' },
    },
  })[0].hasExpectedVersion;

describe('compareDeclaredApplications', () => {
  it('should accept any completed install without a declared version', () => {
    expect(hasExpectedVersion({ installedVersion: '1.0.0' })).toBe(true);
  });

  it('should not accept an install that was interrupted before it set the version', () => {
    expect(hasExpectedVersion({ installedVersion: null })).toBe(false);
    expect(
      hasExpectedVersion({ installedVersion: null, version: '1.0.0' }),
    ).toBe(false);
  });

  it('should accept a development application that was never synced', () => {
    expect(
      hasExpectedVersion({
        installedVersion: null,
        sourceType: ApplicationRegistrationSourceType.LOCAL,
      }),
    ).toBe(true);
  });

  it('should compare the declared version', () => {
    expect(
      hasExpectedVersion({ installedVersion: '1.0.0', version: '1.0.0' }),
    ).toBe(true);
    expect(
      hasExpectedVersion({ installedVersion: '1.0.0', version: '1.1.0' }),
    ).toBe(false);
  });
});
