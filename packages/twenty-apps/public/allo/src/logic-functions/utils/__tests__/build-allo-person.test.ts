import { describe, expect, it } from 'vitest';

import { buildAlloPerson } from 'src/logic-functions/utils/build-allo-person.util';

const PERSON = {
  name: { firstName: ' Jane ', lastName: 'Doe' },
  jobTitle: 'CEO',
  emails: {
    primaryEmail: 'jane@acme.com',
    additionalEmails: ['jane@acme.com', 'j.doe@acme.com'],
  },
  phones: {
    primaryPhoneCallingCode: '+33',
    primaryPhoneNumber: '6 12 34 56 78',
    additionalPhones: [
      { callingCode: '+33', number: '612345678' },
      { callingCode: '+1', number: '(415) 555-0100' },
    ],
  },
};

describe('buildAlloPerson', () => {
  it('should send every phone in E.164 and every email, once each', () => {
    expect(buildAlloPerson(PERSON)).toEqual({
      firstName: 'Jane',
      lastName: 'Doe',
      jobTitle: 'CEO',
      phoneNumbers: ['+33612345678', '+14155550100'],
      emails: ['jane@acme.com', 'j.doe@acme.com'],
      companyId: null,
    });
  });

  it('should clear empty fields', () => {
    expect(
      buildAlloPerson({
        ...PERSON,
        name: { firstName: '', lastName: 'Doe' },
        jobTitle: ' ',
        emails: null,
      }),
    ).toEqual(
      expect.objectContaining({ firstName: null, jobTitle: null, emails: [] }),
    );
  });

  it.each([
    {
      name: 'no phone',
      person: { ...PERSON, phones: null },
    },
    {
      name: 'only a phone saved without its calling code',
      person: {
        ...PERSON,
        phones: {
          primaryPhoneCallingCode: '',
          primaryPhoneNumber: '612345678',
        },
      },
    },
    {
      name: 'no name',
      person: { ...PERSON, name: { firstName: ' ', lastName: null } },
    },
  ])(
    'should leave out a person with $name, which Allo refuses',
    ({ person }) => {
      expect(buildAlloPerson(person)).toBeNull();
    },
  );
});
