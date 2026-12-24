import { createEmailsFromFieldValue } from '@/object-record/record-field/ui/meta-types/input/utils/createEmailsFromFieldValue';
import { createFieldValueFromEmails } from '@/object-record/record-field/ui/meta-types/input/utils/createFieldValueFromEmails';

describe('createFieldValueFromEmails', () => {
  it('should keep categories keyed by email', () => {
    expect(
      createFieldValueFromEmails([
        { email: 'jane@acme.com', category: 'WORK' },
        { email: 'jane@home.com' },
      ]),
    ).toEqual({
      primaryEmail: 'jane@acme.com',
      additionalEmails: ['jane@home.com'],
      categories: { 'jane@acme.com': 'WORK' },
    });
  });

  it('should return null categories and an empty primary email when empty', () => {
    expect(createFieldValueFromEmails([])).toEqual({
      primaryEmail: '',
      additionalEmails: [],
      categories: null,
    });
  });

  it('should round-trip with createEmailsFromFieldValue', () => {
    const fieldValue = {
      primaryEmail: 'a@acme.com',
      additionalEmails: ['b@acme.com'],
      categories: { 'b@acme.com': 'HOME' },
    };

    expect(
      createFieldValueFromEmails(createEmailsFromFieldValue(fieldValue)),
    ).toEqual(fieldValue);
  });
});
