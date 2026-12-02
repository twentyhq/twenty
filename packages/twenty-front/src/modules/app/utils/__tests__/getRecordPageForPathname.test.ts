import { getRecordPageForPathname } from '@/app/utils/getRecordPageForPathname';

const companyList = { type: 'list', objectNamePlural: 'companies' };
const company = {
  type: 'record',
  objectNameSingular: 'company',
  objectRecordId: 'company-id',
};
const person = {
  type: 'record',
  objectNameSingular: 'person',
  objectRecordId: 'person-id',
};

describe('getRecordPageForPathname', () => {
  it.each([
    {
      pathname: '/objects/companies',
      expected: {
        ...companyList,
        isSplitView: false,
        recordShowPages: { first: null, second: null },
      },
    },
    {
      pathname: '/object/company/company-id',
      expected: {
        ...company,
        isSplitView: false,
        recordShowPages: { first: company, second: null },
      },
    },
    {
      pathname: '/objects/companies/split/object/person/person-id',
      expected: {
        ...companyList,
        isSplitView: true,
        recordShowPages: { first: null, second: person },
      },
    },
    {
      pathname: '/object/company/company-id/split/objects/people',
      expected: {
        ...company,
        isSplitView: true,
        recordShowPages: { first: company, second: null },
      },
    },
    {
      pathname: '/object/company/company-id/split/object/person/person-id',
      expected: {
        ...company,
        isSplitView: true,
        recordShowPages: { first: company, second: person },
      },
    },
    {
      pathname: '/object/company/company-id/split/settings/profile',
      expected: {
        ...company,
        isSplitView: true,
        recordShowPages: { first: null, second: null },
      },
    },
    { pathname: '/settings/profile', expected: null },
  ])(
    'identifies the principal page and record pages for $pathname',
    ({ pathname, expected }) => {
      expect(getRecordPageForPathname(pathname)).toEqual(expected);
    },
  );
});
