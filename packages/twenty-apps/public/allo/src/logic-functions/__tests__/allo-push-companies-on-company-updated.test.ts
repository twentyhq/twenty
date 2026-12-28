import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';
import { describe, expect, it } from 'vitest';

import alloPushCompaniesOnCompanyUpdated from 'src/logic-functions/allo-push-companies-on-company-updated';

describe('allo-push-companies-on-company-updated', () => {
  it('should run only when a field Allo shows changes', () => {
    expect(
      alloPushCompaniesOnCompanyUpdated.config.eventTriggerSettings,
    ).toEqual({
      on: 'recordEvent',
      objectUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.universalIdentifier,
      action: 'updated',
      watchedFieldUniversalIdentifiers: [
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.fields.name
          .universalIdentifier,
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.fields.domainName
          .universalIdentifier,
      ],
      batchMode: true,
    });
  });
});
