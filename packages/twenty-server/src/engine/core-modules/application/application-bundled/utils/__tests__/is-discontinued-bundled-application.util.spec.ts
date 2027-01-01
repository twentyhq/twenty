import { BUNDLED_APPLICATIONS } from 'src/engine/core-modules/application/application-bundled/constants/bundled-applications.constant';
import { isDiscontinuedBundledApplication } from 'src/engine/core-modules/application/application-bundled/utils/is-discontinued-bundled-application.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';

const UNKNOWN_UNIVERSAL_IDENTIFIER = '9c34256f-fecf-5369-a39f-f4a4b9539fd4';

describe('isDiscontinuedBundledApplication', () => {
  it('should be true for a bundled app this server does not ship', () => {
    expect(
      isDiscontinuedBundledApplication({
        sourceType: ApplicationRegistrationSourceType.BUNDLED,
        universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER,
      }),
    ).toBe(true);
  });

  it('should be false for a bundled app this server ships', () => {
    expect(
      isDiscontinuedBundledApplication({
        sourceType: ApplicationRegistrationSourceType.BUNDLED,
        universalIdentifier:
          BUNDLED_APPLICATIONS[0].manifest.application.universalIdentifier,
      }),
    ).toBe(false);
  });

  it('should be false for an npm app', () => {
    expect(
      isDiscontinuedBundledApplication({
        sourceType: ApplicationRegistrationSourceType.NPM,
        universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER,
      }),
    ).toBe(false);
  });
});
