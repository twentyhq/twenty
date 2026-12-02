import { matchRecordPages } from '@/object-record/utils/matchRecordPages';

const companyList = {
  pathname: '/objects/companies',
  type: 'list',
  objectNamePlural: 'companies',
};
const company = {
  pathname: '/object/company/company-id',
  type: 'record',
  objectNameSingular: 'company',
  objectRecordId: 'company-id',
};
const person = {
  pathname: '/object/person/person-id',
  type: 'record',
  objectNameSingular: 'person',
  objectRecordId: 'person-id',
};

describe('matchRecordPages', () => {
  it.each([
    [companyList.pathname, { first: companyList, second: null }],
    [company.pathname, { first: company, second: null }],
    [
      companyList.pathname + '/split' + person.pathname,
      { first: companyList, second: person },
    ],
    [
      company.pathname + '/split' + companyList.pathname,
      { first: company, second: companyList },
    ],
    [
      company.pathname + '/split' + person.pathname,
      { first: company, second: person },
    ],
    [
      company.pathname + '/split/settings/profile',
      { first: company, second: null },
    ],
    ['/settings/profile', null],
  ] as const)('identifies the rendered pages at %s', (pathname, expected) => {
    expect(matchRecordPages(pathname)).toEqual(expected);
  });
});
