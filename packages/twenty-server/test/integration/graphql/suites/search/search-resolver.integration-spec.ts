import { COMPANY_GQL_FIELDS } from 'test/integration/constants/company-gql-fields.constants';
import { OBJECT_MODEL_COMMON_FIELDS } from 'test/integration/constants/object-model-common-fields';
import { PERSON_GQL_FIELDS } from 'test/integration/constants/person-gql-fields.constant';
import {
  TEST_COMPANY_1_ID,
  TEST_COMPANY_2_ID,
} from 'test/integration/constants/test-company-ids.constant';
import {
  TEST_PERSON_1_ID,
  TEST_PERSON_2_ID,
  TEST_PERSON_3_ID,
  TEST_PERSON_4_ID,
  TEST_PERSON_5_ID,
  TEST_PERSON_6_ID,
  TEST_PERSON_7_ID,
  TEST_PERSON_8_ID,
  TEST_PERSON_9_ID,
} from 'test/integration/constants/test-person-ids.constant';
import {
  TEST_PET_ID_1,
  TEST_PET_ID_2,
  TEST_PET_ID_3,
  TEST_PET_ID_4,
  TEST_PET_ID_5,
} from 'test/integration/constants/test-pet-ids.constant';
import { createManyOperation } from 'test/integration/graphql/utils/create-many-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { search } from 'test/integration/graphql/utils/search.util';
import { deleteAllRecords } from 'test/integration/utils/delete-all-records';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import {
  eachTestingContextFilter,
  type EachTestingContext,
} from 'twenty-shared/testing';

import {
  decodeCursor,
  encodeCursorData,
} from 'src/engine/api/common/utils/cursors.util';
import { type SearchArgs } from 'src/engine/core-modules/search/dtos/search-args';
import { type SearchResultEdgeDTO } from 'src/engine/core-modules/search/dtos/search-result-edge.dto';
import { type SearchCursor } from 'src/engine/core-modules/search/types/search-cursor.type';

describe('SearchResolver', () => {
  const persons = [
    {
      id: TEST_PERSON_1_ID,
      name: { firstName: 'searchInput1' },
      phones: {
        primaryPhoneNumber: '2071234567',
        primaryPhoneCallingCode: '+44',
        primaryPhoneCountryCode: 'GB',
      },
    },
    {
      id: TEST_PERSON_2_ID,
      name: { firstName: 'searchInput2' },
      phones: {
        primaryPhoneNumber: '5551234567',
        primaryPhoneCallingCode: '+1',
        primaryPhoneCountryCode: 'US',
        additionalPhones: [],
      },
    },
    { id: TEST_PERSON_3_ID, name: { firstName: 'searchInput3' } },
    {
      id: TEST_PERSON_4_ID,
      name: { firstName: 'José', lastName: 'García' },
      jobTitle: 'Café Manager',
      emails: { primaryEmail: 'josé@café.com' },
      phones: {
        primaryPhoneNumber: '123456789',
        primaryPhoneCallingCode: '+33',
        primaryPhoneCountryCode: 'FR',
      },
    },
    {
      id: TEST_PERSON_5_ID,
      name: { firstName: 'François', lastName: 'Müller' },
      jobTitle: 'Manager',
      emails: { primaryEmail: 'françois@naïve.com' },
    },
    {
      id: TEST_PERSON_6_ID,
      name: { firstName: 'Jose', lastName: 'Garcia' },
      jobTitle: 'Cafe Manager',
      emails: { primaryEmail: 'jose@cafe.com' },
    },
    {
      id: TEST_PERSON_7_ID,
      name: { firstName: 'Francois', lastName: 'Muller' },
      jobTitle: 'Manager',
      emails: { primaryEmail: 'francois@naive.com' },
    },
    {
      id: TEST_PERSON_8_ID,
      name: { firstName: 'MultiEmail', lastName: 'Person' },
      emails: {
        primaryEmail: 'primary@example.com',
        additionalEmails: ['secondary@example.com', 'work@company.org'],
      },
    },
    {
      id: TEST_PERSON_9_ID,
      name: { firstName: 'MultiPhone', lastName: 'Person' },
      emails: {
        primaryEmail: 'empty@arrays.com',
        additionalEmails: [],
      },
      phones: {
        primaryPhoneNumber: '9998887777',
        primaryPhoneCallingCode: '+1',
        primaryPhoneCountryCode: 'US',
        additionalPhones: [
          { number: '1112223333', countryCode: 'US', callingCode: '+1' },
          { number: '4445556666', countryCode: 'GB', callingCode: '+44' },
        ],
      },
    },
  ];

  const companies = [
    {
      id: TEST_COMPANY_1_ID,
      name: 'Café Corp',
      domainName: {
        primaryLinkLabel: 'Main Site',
        primaryLinkUrl: 'https://links.example.com',
        secondaryLinks: [
          { label: 'DocsPortal', url: 'docs.links.example.com' },
          { label: 'SupportHub', url: 'support.links.example.com' },
        ],
      },
    },
    {
      id: TEST_COMPANY_2_ID,
      name: 'Naïve Solutions',
      domainName: {
        primaryLinkLabel: 'NaivePortal',
        primaryLinkUrl: 'https://naive.portal.example',
        secondaryLinks: [],
      },
    },
  ];

  const pets = [
    { id: TEST_PET_ID_1, name: 'searchInput1' },
    { id: TEST_PET_ID_2, name: 'searchInput2' },
    { id: TEST_PET_ID_3, name: 'Café' },
    { id: TEST_PET_ID_4, name: 'Naïve' },
    { id: TEST_PET_ID_5, name: '示例商业线索' },
  ];

  const [
    searchInput1Person,
    searchInput2Person,
    searchInput3Person,
    josePerson,
    francoisPerson,
    josePersonNoAccent,
    francoisPersonNoAccent,
    multiEmailPerson,
    multiPhonePerson,
  ] = persons;
  const [cafeCorp, naiveCorp] = companies;
  const [searchInput1Pet, searchInput2Pet, cafePet, naivePet, cjkPet] = pets;

  const EMPTY_SEARCH_SCORE = 1;
  const LABEL_AND_ONE_TEXT_HIT_SCORE = 1.0573087558150291;
  const LABEL_AND_TWO_TEXT_HITS_SCORE = 1.108404964208603;
  const ONE_TEXT_HIT_SCORE = 0.057308755815029144;
  const TWO_TEXT_HITS_SCORE = 0.1084049642086029;

  beforeAll(async () => {
    // TODO refactor not a good practice, or should at least restore afterwards
    await deleteAllRecords('person');
    await deleteAllRecords('company');
    await deleteAllRecords('opportunity');
    await deleteAllRecords('note');
    await deleteAllRecords('task');
    await deleteAllRecords('noteTarget');
    await deleteAllRecords('taskTarget');
    await deleteAllRecords('dashboard');
    await deleteAllRecords('_pet');
    await deleteAllRecords('_surveyResult');
    await deleteAllRecords('_rocket');

    await createManyOperation({
      objectMetadataSingularName: 'pet',
      objectMetadataPluralName: 'pets',
      gqlFields: OBJECT_MODEL_COMMON_FIELDS,
      data: pets,
    });

    await createManyOperation({
      objectMetadataSingularName: 'person',
      objectMetadataPluralName: 'people',
      gqlFields: PERSON_GQL_FIELDS,
      data: persons,
    });

    await waitForAllJobsToFinish();
    await deleteAllRecords('company');

    await createManyOperation({
      objectMetadataSingularName: 'company',
      objectMetadataPluralName: 'companies',
      gqlFields: COMPANY_GQL_FIELDS,
      data: companies,
    });
  });

  const testsUseCases: EachTestingContext<{
    input: SearchArgs;
    eval: {
      orderedRecordIds: string[];
      pageInfo: {
        hasNextPage: boolean;
        decodedEndCursor: SearchCursor | null;
      };
    };
  }>[] = [
    {
      title:
        'should return all records for "isSearchable:true" objects when no search input is provided',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
            'workflow',
            'messageCampaign',
            'messageList',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [
            searchInput1Person.id,
            searchInput2Person.id,
            searchInput3Person.id,
            josePerson.id,
            francoisPerson.id,
            josePersonNoAccent.id,
            francoisPersonNoAccent.id,
            multiEmailPerson.id,
            multiPhonePerson.id,
            naiveCorp.id,
            cafeCorp.id,
            searchInput1Pet.id,
            searchInput2Pet.id,
            cjkPet.id,
            cafePet.id,
            naivePet.id,
          ],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: EMPTY_SEARCH_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: naivePet.id,
            },
          },
        },
      },
    },
    {
      title: 'should return filtered records when search input is provided',
      context: {
        input: {
          searchInput: 'searchInput1',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput1Person.id, searchInput1Pet.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: searchInput1Pet.id,
            },
          },
        },
      },
    },
    {
      title: 'should return record from included Objects only',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          includedObjectNameSingulars: ['pet'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [
            searchInput1Pet.id,
            searchInput2Pet.id,
            cjkPet.id,
            cafePet.id,
            naivePet.id,
          ],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: EMPTY_SEARCH_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: naivePet.id,
            },
          },
        },
      },
    },
    {
      title: 'should not return record from excludedObject',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'person',
            'employmentHistory',
            'petCareAgreement',
            'workflow',
            'messageCampaign',
            'messageList',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [
            naiveCorp.id,
            cafeCorp.id,
            searchInput1Pet.id,
            searchInput2Pet.id,
            cjkPet.id,
            cafePet.id,
            naivePet.id,
          ],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: EMPTY_SEARCH_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: naivePet.id,
            },
          },
        },
      },
    },
    {
      title: 'should return filtered records when filter is provided',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          filter: { id: { eq: searchInput1Pet.id } },
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput1Pet.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: EMPTY_SEARCH_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: searchInput1Pet.id,
            },
          },
        },
      },
    },
    {
      title: 'should limit records number with limit',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 4,
        },
        eval: {
          orderedRecordIds: [
            searchInput1Person.id,
            searchInput2Person.id,
            searchInput3Person.id,
            josePerson.id,
          ],
          pageInfo: {
            hasNextPage: true,
            decodedEndCursor: {
              lastScore: EMPTY_SEARCH_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: josePerson.id,
            },
          },
        },
      },
    },
    {
      title: 'should return endCursor when paginating',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 2,
        },
        eval: {
          orderedRecordIds: [searchInput1Person.id, searchInput2Person.id],
          pageInfo: {
            hasNextPage: true,
            decodedEndCursor: {
              lastScore: EMPTY_SEARCH_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: searchInput2Person.id,
            },
          },
        },
      },
    },
    {
      title: 'should return endCursor when paginating with Cursor',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          after: encodeCursorData({
            lastScore: EMPTY_SEARCH_SCORE,
            lastObjectNameSingular: 'person',
            lastRecordId: searchInput2Person.id,
          }),
          limit: 2,
        },
        eval: {
          orderedRecordIds: [searchInput3Person.id, josePerson.id],
          pageInfo: {
            hasNextPage: true,
            decodedEndCursor: {
              lastScore: EMPTY_SEARCH_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: josePerson.id,
            },
          },
        },
      },
    },
    {
      title: 'should limit records number with limit and searchInput',
      context: {
        input: {
          searchInput: 'searchInput',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 4,
        },
        eval: {
          orderedRecordIds: [
            searchInput1Person.id,
            searchInput2Person.id,
            searchInput3Person.id,
            searchInput1Pet.id,
          ],
          pageInfo: {
            hasNextPage: true,
            decodedEndCursor: {
              lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: searchInput1Pet.id,
            },
          },
        },
      },
    },
    {
      title: 'should return endCursor when paginating with searchInput',
      context: {
        input: {
          searchInput: 'searchInput',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 2,
        },
        eval: {
          orderedRecordIds: [searchInput1Person.id, searchInput2Person.id],
          pageInfo: {
            hasNextPage: true,
            decodedEndCursor: {
              lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: searchInput2Person.id,
            },
          },
        },
      },
    },
    {
      title:
        'should return endCursor when paginating with searchInput with Cursor',
      context: {
        input: {
          searchInput: 'searchInput',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          after: encodeCursorData({
            lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
            lastObjectNameSingular: 'person',
            lastRecordId: searchInput2Person.id,
          }),
          limit: 2,
        },
        eval: {
          orderedRecordIds: [searchInput3Person.id, searchInput1Pet.id],
          pageInfo: {
            hasNextPage: true,
            decodedEndCursor: {
              lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: searchInput1Pet.id,
            },
          },
        },
      },
    },
    {
      title:
        'should return endCursor when paginating with searchInput with Cursor and filter',
      context: {
        input: {
          searchInput: 'searchInput',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          after: encodeCursorData({
            lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
            lastObjectNameSingular: 'person',
            lastRecordId: searchInput2Person.id,
          }),
          limit: 2,
          filter: { id: { neq: searchInput1Pet.id } },
        },
        eval: {
          orderedRecordIds: [searchInput3Person.id, searchInput2Pet.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: searchInput2Pet.id,
            },
          },
        },
      },
    },
    {
      title: 'should paginate properly with excludedObject',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'person',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 1,
        },
        eval: {
          orderedRecordIds: [naiveCorp.id],
          pageInfo: {
            hasNextPage: true,
            decodedEndCursor: {
              lastScore: EMPTY_SEARCH_SCORE,
              lastObjectNameSingular: 'company',
              lastRecordId: naiveCorp.id,
            },
          },
        },
      },
    },
    {
      title: 'should paginate properly with included Objects only',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          includedObjectNameSingulars: ['pet'],
          limit: 1,
        },
        eval: {
          orderedRecordIds: [searchInput1Pet.id],
          pageInfo: {
            hasNextPage: true,
            decodedEndCursor: {
              lastScore: EMPTY_SEARCH_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: searchInput1Pet.id,
            },
          },
        },
      },
    },
    {
      title: 'should paginate properly when no records are returned',
      context: {
        input: {
          searchInput: '',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 0,
        },
        eval: {
          orderedRecordIds: [],
          pageInfo: {
            hasNextPage: true,
            decodedEndCursor: null,
          },
        },
      },
    },
    {
      title:
        'should find both "José" and "Jose" when searching for "jose" (bidirectional accent-insensitive)',
      context: {
        input: {
          searchInput: 'jose',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [josePerson.id, josePersonNoAccent.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: LABEL_AND_TWO_TEXT_HITS_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: josePersonNoAccent.id,
            },
          },
        },
      },
    },
    {
      title:
        'should find both "García" and "Garcia" when searching for "garcia" (bidirectional accent-insensitive)',
      context: {
        input: {
          searchInput: 'garcia',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [josePerson.id, josePersonNoAccent.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: josePersonNoAccent.id,
            },
          },
        },
      },
    },
    {
      title:
        'should find both accented and non-accented "Café"/"Cafe" records when searching for "cafe" (bidirectional accent-insensitive)',
      context: {
        input: {
          searchInput: 'cafe',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [
            cafeCorp.id,
            cafePet.id,
            josePerson.id,
            josePersonNoAccent.id,
          ],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: TWO_TEXT_HITS_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: josePersonNoAccent.id,
            },
          },
        },
      },
    },
    {
      title:
        'should find both accented and non-accented "Naïve"/"Naive" records when searching for "naive" (bidirectional accent-insensitive)',
      context: {
        input: {
          searchInput: 'naive',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [
            naiveCorp.id,
            naivePet.id,
            francoisPerson.id,
            francoisPersonNoAccent.id,
          ],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: francoisPersonNoAccent.id,
            },
          },
        },
      },
    },
    {
      title:
        'should find both "Müller" and "Muller" when searching for "muller" (bidirectional accent-insensitive)',
      context: {
        input: {
          searchInput: 'muller',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [francoisPerson.id, francoisPersonNoAccent.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: francoisPersonNoAccent.id,
            },
          },
        },
      },
    },
    {
      title:
        'should find both "François" and "Francois" when searching for "francois" (bidirectional accent-insensitive)',
      context: {
        input: {
          searchInput: 'francois',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [francoisPerson.id, francoisPersonNoAccent.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: LABEL_AND_TWO_TEXT_HITS_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: francoisPersonNoAccent.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by raw phone number',
      context: {
        input: {
          searchInput: '2071234567',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput1Person.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: searchInput1Person.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by international phone number with plus',
      context: {
        input: {
          searchInput: '+442071234567',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput1Person.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: searchInput1Person.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by international phone number without plus',
      context: {
        input: {
          searchInput: '442071234567',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput1Person.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: searchInput1Person.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by trunk prefix phone number (UK)',
      context: {
        input: {
          searchInput: '02071234567',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput1Person.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: searchInput1Person.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by trunk prefix phone number (France)',
      context: {
        input: {
          searchInput: '0123456789',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [josePerson.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: josePerson.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by US phone number (raw national)',
      context: {
        input: {
          searchInput: '5551234567',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput2Person.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: searchInput2Person.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by partial phone number',
      context: {
        input: {
          searchInput: '555123',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput2Person.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: searchInput2Person.id,
            },
          },
        },
      },
    },
    {
      title:
        'should find multiple persons when phone search matches multiple records',
      context: {
        input: {
          searchInput: '123456789',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [josePerson.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: josePerson.id,
            },
          },
        },
      },
    },
    {
      title:
        'should rank phone search results appropriately vs other field matches',
      context: {
        input: {
          searchInput: 'searchInput1',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput1Person.id, searchInput1Pet.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'pet',
              lastRecordId: searchInput1Pet.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by additional email (secondary email)',
      context: {
        input: {
          searchInput: 'secondary@example.com',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [multiEmailPerson.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: multiEmailPerson.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by additional email (work email)',
      context: {
        input: {
          searchInput: 'work@company.org',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [multiEmailPerson.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: multiEmailPerson.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by partial additional email',
      context: {
        input: {
          searchInput: 'company.org',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [multiEmailPerson.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: multiEmailPerson.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by additional phone number',
      context: {
        input: {
          searchInput: '1112223333',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [multiPhonePerson.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: multiPhonePerson.id,
            },
          },
        },
      },
    },
    {
      title: 'should find person by second additional phone number',
      context: {
        input: {
          searchInput: '4445556666',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [multiPhonePerson.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: multiPhonePerson.id,
            },
          },
        },
      },
    },
    {
      title: 'should find company by secondary link url',
      context: {
        input: {
          searchInput: 'docs.links.example.com',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [cafeCorp.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'company',
              lastRecordId: cafeCorp.id,
            },
          },
        },
      },
    },
    {
      title: 'should find company by secondary link label',
      context: {
        input: {
          searchInput: 'DocsPortal',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [cafeCorp.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'company',
              lastRecordId: cafeCorp.id,
            },
          },
        },
      },
    },
    {
      title: 'should handle empty additional emails array',
      context: {
        input: {
          searchInput: 'empty@arrays.com',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [multiPhonePerson.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: multiPhonePerson.id,
            },
          },
        },
      },
    },
    {
      title: 'should handle empty additional phones array',
      context: {
        input: {
          searchInput: '5551234567',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [searchInput2Person.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'person',
              lastRecordId: searchInput2Person.id,
            },
          },
        },
      },
    },
    {
      title: 'should handle empty secondary links array',
      context: {
        input: {
          searchInput: 'NaivePortal',
          excludedObjectNameSingulars: ['workspaceMember'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [naiveCorp.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: ONE_TEXT_HIT_SCORE,
              lastObjectNameSingular: 'company',
              lastRecordId: naiveCorp.id,
            },
          },
        },
      },
    },
    {
      title:
        'should find CJK records via ILIKE fallback when tsvector tokenization fails',
      context: {
        input: {
          searchInput: '商业',
          excludedObjectNameSingulars: [
            'workspaceMember',
            'employmentHistory',
            'petCareAgreement',
          ],
          includedObjectNameSingulars: ['pet'],
          limit: 50,
        },
        eval: {
          orderedRecordIds: [cjkPet.id],
          pageInfo: {
            hasNextPage: false,
            decodedEndCursor: {
              lastScore: 0,
              lastObjectNameSingular: 'pet',
              lastRecordId: cjkPet.id,
            },
          },
        },
      },
    },
  ];

  it.each(eachTestingContextFilter(testsUseCases))(
    '$title',
    async ({ context }) => {
      const response = await search({
        ...context.input,
        expectToFail: false,
      });

      expect(response.data).toBeDefined();
      expect(response.data.search).toBeDefined();

      const searchResult = response.data.search;
      const edges = searchResult.edges;
      const pageInfo = searchResult.pageInfo;

      if (context.eval.orderedRecordIds.length > 0) {
        expect(edges).not.toHaveLength(0);
      } else {
        expect(edges).toHaveLength(0);
      }

      expect(
        edges.map((edge: SearchResultEdgeDTO) => edge.node.recordId),
      ).toEqual(context.eval.orderedRecordIds);

      expect(pageInfo).toBeDefined();
      expect(context.eval.pageInfo.hasNextPage).toEqual(pageInfo.hasNextPage);
      expect(context.eval.pageInfo.decodedEndCursor).toEqual(
        pageInfo.endCursor
          ? decodeCursor(pageInfo.endCursor)
          : pageInfo.endCursor,
      );
    },
  );

  it('should return cursor for each search edge', async () => {
    const response = await search({
      searchInput: 'searchInput',
      excludedObjectNameSingulars: [
        'workspaceMember',
        'employmentHistory',
        'petCareAgreement',
      ],
      limit: 2,
      expectToFail: false,
    });

    const expectedResult = {
      edges: [
        {
          cursor: encodeCursorData({
            lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
            lastObjectNameSingular: 'person',
            lastRecordId: searchInput1Person.id,
          }),
        },
        {
          cursor: encodeCursorData({
            lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
            lastObjectNameSingular: 'person',
            lastRecordId: searchInput2Person.id,
          }),
        },
      ],
      pageInfo: {
        hasNextPage: true,
        endCursor: encodeCursorData({
          lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
          lastObjectNameSingular: 'person',
          lastRecordId: searchInput2Person.id,
        }),
      },
    };

    expect({
      ...response.data.search,
      edges: response.data.search.edges.map((edge: SearchResultEdgeDTO) => ({
        cursor: edge.cursor,
      })),
    }).toEqual(expectedResult);
  });

  it('should return cursor for each search edge with after cursor input', async () => {
    const response = await search({
      searchInput: 'searchInput',
      excludedObjectNameSingulars: [
        'workspaceMember',
        'employmentHistory',
        'petCareAgreement',
      ],
      limit: 2,
      after: encodeCursorData({
        lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
        lastObjectNameSingular: 'person',
        lastRecordId: searchInput2Person.id,
      }),
      expectToFail: false,
    });

    const expectedResult = {
      edges: [
        {
          cursor: encodeCursorData({
            lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
            lastObjectNameSingular: 'person',
            lastRecordId: searchInput3Person.id,
          }),
        },
        {
          cursor: encodeCursorData({
            lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
            lastObjectNameSingular: 'pet',
            lastRecordId: searchInput1Pet.id,
          }),
        },
      ],
      pageInfo: {
        hasNextPage: true,
        endCursor: encodeCursorData({
          lastScore: LABEL_AND_ONE_TEXT_HIT_SCORE,
          lastObjectNameSingular: 'pet',
          lastRecordId: searchInput1Pet.id,
        }),
      },
    };

    expect({
      ...response.data.search,
      edges: response.data.search.edges.map((edge: SearchResultEdgeDTO) => ({
        cursor: edge.cursor,
      })),
    }).toEqual(expectedResult);
  });

  it.each([
    { searchInput: 'naive', limit: 1 },
    { searchInput: '', limit: 3 },
  ])(
    'should return every record exactly once when paginating across objects (searchInput "$searchInput", limit $limit)',
    async ({ searchInput, limit }) => {
      const excludedObjectNameSingulars = [
        'workspaceMember',
        'employmentHistory',
        'petCareAgreement',
        'workflow',
        'messageCampaign',
        'messageList',
      ];

      const singlePageResponse = await search({
        searchInput,
        excludedObjectNameSingulars,
        limit: 50,
        expectToFail: false,
      });

      const paginatedRecordIds: string[] = [];
      let after: string | undefined;
      let hasNextPage = true;

      for (let pageIndex = 0; hasNextPage && pageIndex < 50; pageIndex++) {
        const response = await search({
          searchInput,
          excludedObjectNameSingulars,
          limit,
          after,
          expectToFail: false,
        });

        const { edges, pageInfo } = response.data.search;

        paginatedRecordIds.push(
          ...edges.map((edge: SearchResultEdgeDTO) => edge.node.recordId),
        );
        hasNextPage = pageInfo.hasNextPage;
        after = pageInfo.endCursor ?? undefined;
      }

      expect(paginatedRecordIds).toEqual(
        singlePageResponse.data.search.edges.map(
          (edge: SearchResultEdgeDTO) => edge.node.recordId,
        ),
      );
    },
  );

  describe('relevance score', () => {
    const johnDeereCompany = {
      id: '56a36328-1c06-4b19-94fd-66403ff9608a',
      name: 'John Deere',
    };
    const johnSmithPerson = {
      id: 'aeaec977-e15e-465f-ba09-a6b7890d6d12',
      name: { firstName: 'John', lastName: 'Smith' },
    };
    const johnDoePerson = {
      id: 'a8041567-7bda-4158-858f-2b32d477a08b',
      name: { firstName: 'John', lastName: 'Doe' },
    };
    const johnDeereNote = {
      id: '99b8f860-d1fa-4d7a-87c3-1cd7da1013a4',
      title: 'John Deere sync',
    };
    const taskMentioningJohnDeere = {
      id: '73da4120-f572-4fea-b9fb-a9e5ebd8c842',
      title: 'Quarterly review',
      bodyV2: {
        blocknote: null,
        markdown:
          'John Deere called. John Deere wants a demo. Send John Deere the deck.',
      },
    };

    const createdRecords = [
      { objectMetadataSingularName: 'company', record: johnDeereCompany },
      { objectMetadataSingularName: 'person', record: johnSmithPerson },
      { objectMetadataSingularName: 'person', record: johnDoePerson },
      { objectMetadataSingularName: 'note', record: johnDeereNote },
      { objectMetadataSingularName: 'task', record: taskMentioningJohnDeere },
    ];

    beforeAll(async () => {
      await createManyOperation({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        data: [johnDeereCompany],
      });
      await createManyOperation({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        data: [johnSmithPerson, johnDoePerson],
      });
      await createManyOperation({
        objectMetadataSingularName: 'note',
        objectMetadataPluralName: 'notes',
        data: [johnDeereNote],
      });
      await createManyOperation({
        objectMetadataSingularName: 'task',
        objectMetadataPluralName: 'tasks',
        data: [taskMentioningJohnDeere],
      });
    });

    afterAll(async () => {
      for (const { objectMetadataSingularName, record } of createdRecords) {
        await destroyOneOperation({
          objectMetadataSingularName,
          recordId: record.id,
        });
      }
    });

    it('ranks label matches first, weighted by object, and body-only matches last', async () => {
      const response = await search({
        searchInput: 'John Deere',
        includedObjectNameSingulars: ['company', 'person', 'note', 'task'],
        limit: 10,
        expectToFail: false,
      });

      expect(
        response.data.search.edges.map(
          (edge: SearchResultEdgeDTO) => edge.node.recordId,
        ),
      ).toEqual([
        johnDeereCompany.id,
        johnDeereNote.id,
        johnDoePerson.id,
        johnSmithPerson.id,
        taskMentioningJohnDeere.id,
      ]);
    });
  });
});
