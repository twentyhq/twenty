import { randomUUID } from 'node:crypto';

import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { destroyManyOperationFactory } from 'test/integration/graphql/utils/destroy-many-operation-factory.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { findOneOperationFactory } from 'test/integration/graphql/utils/find-one-operation-factory.util';
import { groupByOperationFactory } from 'test/integration/graphql/utils/group-by-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneViewFilterGroup } from 'test/integration/metadata/suites/view-filter-group/utils/create-one-view-filter-group.util';
import { createOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/create-one-view-filter.util';
import { createOneViewSort } from 'test/integration/metadata/suites/view-sort/utils/create-one-view-sort.util';
import { createOneViewOnObject } from 'test/integration/metadata/suites/view/utils/create-one-view-on-object.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import {
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-shared/types';

import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const PERSON_IDS = [randomUUID(), randomUUID(), randomUUID()];
const SUFFIX = randomUUID().slice(0, 8);
const FILTER_VALUE = `filtered-${SUFFIX}`;
const SEARCH_TEXT = `searched-${SUFFIX}`;
const KEPT_JOB_TITLE = `${FILTER_VALUE} ${SEARCH_TEXT}`;

const findPeopleJobTitles = ({
  viewId,
  orderBy,
}: {
  viewId: string;
  orderBy?: object;
}) =>
  makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'person',
      objectMetadataPluralName: 'people',
      gqlFields: 'jobTitle',
      filter: { id: { in: PERSON_IDS } },
      orderBy,
      viewId,
    }),
  );

const getJobTitles = (response: {
  body: { data: { people: { edges: { node: { jobTitle: string } }[] } } };
}) => response.body.data.people.edges.map(({ node }) => node.jobTitle);

describe('find many with a view (integration)', () => {
  let viewId: string;
  let sortedViewId: string;
  let companyViewId: string;

  beforeAll(async () => {
    const response = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        gqlFields: 'id',
        data: [
          { id: PERSON_IDS[0], jobTitle: KEPT_JOB_TITLE },
          { id: PERSON_IDS[1], jobTitle: FILTER_VALUE },
          { id: PERSON_IDS[2], jobTitle: SEARCH_TEXT },
        ],
      }),
    );

    expect(response.body.errors).toBeUndefined();

    viewId = await createOneViewOnObject({
      objectNameSingular: 'person',
      input: {
        name: `Find many view ${SUFFIX}`,
        anyFieldFilterValue: SEARCH_TEXT,
      },
    });

    const { data: viewFilterGroupData } = await createOneViewFilterGroup({
      expectToFail: false,
      gqlFields: 'id',
      input: {
        viewId,
        logicalOperator: ViewFilterGroupLogicalOperator.AND,
        positionInViewFilterGroup: 0,
      },
    });

    await createOneViewFilter({
      expectToFail: false,
      gqlFields: 'id',
      input: {
        viewId,
        viewFilterGroupId: viewFilterGroupData.createViewFilterGroup.id,
        fieldMetadataId: await findFieldMetadataIdByName({
          objectMetadataId: await findObjectMetadataIdByName('person'),
          fieldName: 'jobTitle',
        }),
        operand: ViewFilterOperand.CONTAINS,
        value: FILTER_VALUE,
        positionInViewFilterGroup: 0,
      },
    });

    sortedViewId = await createOneViewOnObject({
      objectNameSingular: 'person',
      input: { name: `Sorted find many view ${SUFFIX}` },
    });

    await createOneViewSort({
      expectToFail: false,
      gqlFields: 'id',
      input: {
        viewId: sortedViewId,
        fieldMetadataId: await findFieldMetadataIdByName({
          objectMetadataId: await findObjectMetadataIdByName('person'),
          fieldName: 'jobTitle',
        }),
        direction: ViewSortDirection.DESC,
      },
    });

    companyViewId = await createOneViewOnObject({
      objectNameSingular: 'company',
      input: { name: `Company view ${SUFFIX}` },
    });
  });

  afterAll(async () => {
    await destroyOneView({ viewId, expectToFail: false });
    await destroyOneView({ viewId: sortedViewId, expectToFail: false });
    await destroyOneView({ viewId: companyViewId, expectToFail: false });

    const response = await makeGraphqlApiRequest(
      destroyManyOperationFactory({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        gqlFields: 'id',
        filter: { id: { in: PERSON_IDS } },
      }),
    );

    expect(response.body.errors).toBeUndefined();
  });

  it('should apply the view filters and search text on top of the given filter', async () => {
    const response = await findPeopleJobTitles({ viewId });

    expect(response.body.errors).toBeUndefined();
    expect(getJobTitles(response)).toEqual([KEPT_JOB_TITLE]);
  });

  it('should order records as the view sorts them', async () => {
    const response = await findPeopleJobTitles({ viewId: sortedViewId });

    expect(response.body.errors).toBeUndefined();
    expect(getJobTitles(response)).toEqual(
      [KEPT_JOB_TITLE, FILTER_VALUE, SEARCH_TEXT].sort().reverse(),
    );
  });

  it('should order records as asked rather than as the view sorts them', async () => {
    const response = await findPeopleJobTitles({
      viewId: sortedViewId,
      orderBy: {
        jobTitle: 'AscNullsLast',
      },
    });

    expect(response.body.errors).toBeUndefined();
    expect(getJobTitles(response)).toEqual(
      [KEPT_JOB_TITLE, FILTER_VALUE, SEARCH_TEXT].sort(),
    );
  });

  it('should apply the view through the REST API', async () => {
    const response = await makeRestApiRequest({
      method: 'get',
      path: `/people?view_id=${viewId}&filter=id[in]:[${PERSON_IDS.join(',')}]`,
    });

    expect(response.status).toBe(200);
    expect(
      response.body.data.people.map(
        ({ jobTitle }: { jobTitle: string }) => jobTitle,
      ),
    ).toEqual([KEPT_JOB_TITLE]);
  });

  it('should reject a view of another object', async () => {
    const response = await findPeopleJobTitles({ viewId: companyViewId });

    expect(response.body.data).toEqual({ people: null });
    expect(response.body.errors[0].extensions.userFriendlyMessage).toBe(
      'This view was not found.',
    );
  });

  it('should reject an unknown view', async () => {
    const response = await findPeopleJobTitles({ viewId: randomUUID() });

    expect(response.body.errors[0].extensions.userFriendlyMessage).toBe(
      'This view was not found.',
    );
  });

  it('should reject a view of another object when grouping', async () => {
    const response = await makeGraphqlApiRequest(
      groupByOperationFactory({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        groupBy: [{ jobTitle: true }],
        viewId: companyViewId,
      }),
    );

    expect(response.body.errors[0].extensions.userFriendlyMessage).toBe(
      'This view was not found.',
    );
  });
  // Noon UTC on the 15th is already the 16th in Kiritimati (UTC+14)
  it('should resolve view date filters in the member time zone', async () => {
    const personId = randomUUID();
    const dateViewId = await createOneViewOnObject({
      objectNameSingular: 'person',
      input: { name: `Date find many view ${SUFFIX}` },
    });

    const setMemberTimeZone = (timeZone: string) =>
      makeGraphqlApiRequest(
        updateOneOperationFactory({
          objectMetadataSingularName: 'workspaceMember',
          gqlFields: 'timeZone',
          recordId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          data: { timeZone },
        }),
      );

    const findPersonIds = async () => {
      const response = await makeGraphqlApiRequest(
        findManyOperationFactory({
          objectMetadataSingularName: 'person',
          objectMetadataPluralName: 'people',
          gqlFields: 'id',
          filter: { id: { eq: personId } },
          viewId: dateViewId,
        }),
      );

      expect(response.body.errors).toBeUndefined();

      return response.body.data.people.edges.map(
        ({ node }: { node: { id: string } }) => node.id,
      );
    };

    const originalTimeZone = (
      await makeGraphqlApiRequest(
        findOneOperationFactory({
          objectMetadataSingularName: 'workspaceMember',
          gqlFields: 'timeZone',
          filter: { id: { eq: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE } },
        }),
      )
    ).body.data.workspaceMember.timeZone;

    await setMemberTimeZone('Pacific/Kiritimati');

    try {
      await makeGraphqlApiRequest(
        createManyOperationFactory({
          objectMetadataSingularName: 'person',
          objectMetadataPluralName: 'people',
          gqlFields: 'id',
          data: [{ id: personId, createdAt: '2026-01-15T12:00:00.000Z' }],
        }),
      );

      await createOneViewFilter({
        expectToFail: false,
        gqlFields: 'id',
        input: {
          viewId: dateViewId,
          fieldMetadataId: await findFieldMetadataIdByName({
            objectMetadataId: await findObjectMetadataIdByName('person'),
            fieldName: 'createdAt',
          }),
          operand: ViewFilterOperand.IS_BETWEEN,
          value: JSON.stringify({ start: '2026-01-15', end: '2026-01-15' }),
        },
      });

      expect(await findPersonIds()).toEqual([]);

      await setMemberTimeZone('UTC');

      expect(await findPersonIds()).toEqual([personId]);
    } finally {
      await setMemberTimeZone(originalTimeZone);
      await destroyOneView({ viewId: dateViewId, expectToFail: false });
      await makeGraphqlApiRequest(
        destroyManyOperationFactory({
          objectMetadataSingularName: 'person',
          objectMetadataPluralName: 'people',
          gqlFields: 'id',
          filter: { id: { eq: personId } },
        }),
      );
    }
  });
});
