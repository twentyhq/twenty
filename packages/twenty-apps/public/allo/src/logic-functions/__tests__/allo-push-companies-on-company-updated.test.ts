import { describe, expect, it } from 'vitest';

import alloPushCompaniesOnCompanyUpdated from 'src/logic-functions/allo-push-companies-on-company-updated';

describe('allo-push-companies-on-company-updated', () => {
  it('should run only when a field Allo shows changes', () => {
    expect(
      alloPushCompaniesOnCompanyUpdated.config.databaseEventTriggerSettings,
    ).toEqual({
      eventName: 'company.updated',
      updatedFields: ['name', 'domainName'],
      batchMode: true,
    });
  });
});
