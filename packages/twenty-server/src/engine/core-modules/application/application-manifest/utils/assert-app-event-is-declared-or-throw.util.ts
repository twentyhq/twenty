import { type AppEventTriggerManifestSettings } from 'twenty-shared/application';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const assertAppEventIsDeclaredOrThrow = ({
  settings,
  declaredEventUniversalIdentifiers,
  subject,
}: {
  settings: Pick<AppEventTriggerManifestSettings, 'eventUniversalIdentifier'>;
  declaredEventUniversalIdentifiers: ReadonlySet<string>;
  subject: string;
}): void => {
  if (
    !declaredEventUniversalIdentifiers.has(settings.eventUniversalIdentifier)
  ) {
    throw new ApplicationException(
      `${subject} is triggered by event "${settings.eventUniversalIdentifier}", which this application does not declare`,
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }
};
