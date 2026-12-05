import { createManyOperation } from 'test/integration/graphql/utils/create-many-operation.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequestWithApiKey } from 'test/integration/graphql/utils/make-graphql-api-request-with-api-key.util';
import { deleteOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata.util';
import { createMorphRelationBetweenObjects } from 'test/integration/metadata/suites/object-metadata/utils/create-morph-relation-between-objects.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { FieldMetadataType } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';

type Connection<TNode> = { edges: { node: TNode }[] };

const toSortedIds = (connection: Connection<{ id: string }>) =>
  connection.edges.map(({ node }) => node.id).sort();

const createRecords = async (
  input: Parameters<typeof createManyOperation>[0],
) => {
  const { errors } = await createManyOperation(input);

  expect(errors).toBeUndefined();
};

const findRecords = async <TNode>({
  objectMetadataSingularName,
  objectMetadataPluralName,
  gqlFields,
  ids,
}: {
  objectMetadataSingularName: string;
  objectMetadataPluralName: string;
  gqlFields: string;
  ids: string[];
}): Promise<TNode[]> => {
  const response = await makeGraphqlApiRequestWithApiKey(
    findManyOperationFactory({
      objectMetadataSingularName,
      objectMetadataPluralName,
      gqlFields,
      filter: { id: { in: ids } },
    }),
  ).expect(200);

  expect(response.body.errors).toBeUndefined();

  return response.body.data[objectMetadataPluralName].edges.map(
    ({ node }: { node: TNode }) => node,
  );
};

describe('findMany morph relation records', () => {
  let opportunityObjectMetadataId = '';
  let personObjectMetadataId = '';
  let companyObjectMetadataId = '';

  beforeAll(async () => {
    ({
      data: {
        createOneObject: { id: opportunityObjectMetadataId },
      },
    } = await createOneObjectMetadata({
      input: {
        nameSingular: 'opportunityForMorphRelation',
        namePlural: 'opportunitiesForMorphRelation',
        labelSingular: 'Opportunity For Morph Relation',
        labelPlural: 'Opportunities For Morph Relation',
        icon: 'IconTargetArrow',
      },
    }));

    ({
      data: {
        createOneObject: { id: personObjectMetadataId },
      },
    } = await createOneObjectMetadata({
      input: {
        nameSingular: 'personForMorphRelation',
        namePlural: 'peopleForMorphRelation',
        labelSingular: 'Person For Morph Relation',
        labelPlural: 'People For Morph Relation',
        icon: 'IconUser',
      },
    }));

    ({
      data: {
        createOneObject: { id: companyObjectMetadataId },
      },
    } = await createOneObjectMetadata({
      input: {
        nameSingular: 'companyForMorphRelation',
        namePlural: 'companiesForMorphRelation',
        labelSingular: 'Company For Morph Relation',
        labelPlural: 'Companies For Morph Relation',
        icon: 'IconBuildingSkyscraper',
      },
    }));
  });

  afterAll(async () => {
    for (const idToDelete of [
      opportunityObjectMetadataId,
      personObjectMetadataId,
      companyObjectMetadataId,
    ]) {
      await updateOneObjectMetadata({
        expectToFail: false,
        input: { idToUpdate: idToDelete, updatePayload: { isActive: false } },
      });
      await deleteOneObjectMetadata({ input: { idToDelete } });
    }
  });

  describe('MANY_TO_ONE', () => {
    let morphFieldId = '';

    const personIds = [v4(), v4()];
    const companyId = v4();
    const personOwnedOpportunityIds = [v4(), v4()];
    const companyOwnedOpportunityId = v4();
    const unownedOpportunityId = v4();

    beforeAll(async () => {
      ({ id: morphFieldId } = await createMorphRelationBetweenObjects({
        objectMetadataId: opportunityObjectMetadataId,
        firstTargetObjectMetadataId: personObjectMetadataId,
        secondTargetObjectMetadataId: companyObjectMetadataId,
        type: FieldMetadataType.MORPH_RELATION,
        relationType: RelationType.MANY_TO_ONE,
        name: 'owner',
        targetFieldLabel: 'Owned opportunity',
      }));

      await createRecords({
        objectMetadataSingularName: 'personForMorphRelation',
        objectMetadataPluralName: 'peopleForMorphRelation',
        data: personIds.map((id, index) => ({
          id,
          name: `Person ${index + 1}`,
        })),
      });

      await createRecords({
        objectMetadataSingularName: 'companyForMorphRelation',
        objectMetadataPluralName: 'companiesForMorphRelation',
        data: [{ id: companyId, name: 'Company 1' }],
      });

      await createRecords({
        objectMetadataSingularName: 'opportunityForMorphRelation',
        objectMetadataPluralName: 'opportunitiesForMorphRelation',
        data: [
          {
            id: personOwnedOpportunityIds[0],
            name: 'Owned by person 1',
            ownerPersonForMorphRelationId: personIds[0],
          },
          {
            id: personOwnedOpportunityIds[1],
            name: 'Also owned by person 1',
            ownerPersonForMorphRelationId: personIds[0],
          },
          {
            id: companyOwnedOpportunityId,
            name: 'Owned by company 1',
            ownerCompanyForMorphRelationId: companyId,
          },
          { id: unownedOpportunityId, name: 'Unowned' },
        ],
      });
    });

    afterAll(async () => {
      await deleteOneFieldMetadata({
        input: { idToDelete: morphFieldId },
      }).catch(() => {});
    });

    it('should resolve each morph target on the source records', async () => {
      const opportunities = await findRecords<{
        id: string;
        ownerPersonForMorphRelationId: string | null;
        ownerPersonForMorphRelation: { id: string; name: string } | null;
        ownerCompanyForMorphRelationId: string | null;
        ownerCompanyForMorphRelation: { id: string; name: string } | null;
      }>({
        objectMetadataSingularName: 'opportunityForMorphRelation',
        objectMetadataPluralName: 'opportunitiesForMorphRelation',
        gqlFields: `
          id
          ownerPersonForMorphRelationId
          ownerPersonForMorphRelation {
            id
            name
          }
          ownerCompanyForMorphRelationId
          ownerCompanyForMorphRelation {
            id
            name
          }
        `,
        ids: [
          ...personOwnedOpportunityIds,
          companyOwnedOpportunityId,
          unownedOpportunityId,
        ],
      });

      const opportunityById = new Map(
        opportunities.map((opportunity) => [opportunity.id, opportunity]),
      );

      expect(opportunityById.size).toBe(4);

      for (const opportunityId of personOwnedOpportunityIds) {
        expect(opportunityById.get(opportunityId)).toEqual({
          id: opportunityId,
          ownerPersonForMorphRelationId: personIds[0],
          ownerPersonForMorphRelation: { id: personIds[0], name: 'Person 1' },
          ownerCompanyForMorphRelationId: null,
          ownerCompanyForMorphRelation: null,
        });
      }

      expect(opportunityById.get(companyOwnedOpportunityId)).toEqual({
        id: companyOwnedOpportunityId,
        ownerPersonForMorphRelationId: null,
        ownerPersonForMorphRelation: null,
        ownerCompanyForMorphRelationId: companyId,
        ownerCompanyForMorphRelation: { id: companyId, name: 'Company 1' },
      });

      expect(opportunityById.get(unownedOpportunityId)).toEqual({
        id: unownedOpportunityId,
        ownerPersonForMorphRelationId: null,
        ownerPersonForMorphRelation: null,
        ownerCompanyForMorphRelationId: null,
        ownerCompanyForMorphRelation: null,
      });
    });

    it('should resolve the inverse to-many relation on each target', async () => {
      const people = await findRecords<{
        id: string;
        ownedOpportunity: Connection<{ id: string }>;
      }>({
        objectMetadataSingularName: 'personForMorphRelation',
        objectMetadataPluralName: 'peopleForMorphRelation',
        gqlFields: 'id ownedOpportunity { edges { node { id } } }',
        ids: personIds,
      });

      const ownedOpportunityIdsByPersonId = new Map(
        people.map((person) => [
          person.id,
          toSortedIds(person.ownedOpportunity),
        ]),
      );

      expect(ownedOpportunityIdsByPersonId.get(personIds[0])).toEqual(
        [...personOwnedOpportunityIds].sort(),
      );
      expect(ownedOpportunityIdsByPersonId.get(personIds[1])).toEqual([]);

      const [company] = await findRecords<{
        id: string;
        ownedOpportunity: Connection<{ id: string }>;
      }>({
        objectMetadataSingularName: 'companyForMorphRelation',
        objectMetadataPluralName: 'companiesForMorphRelation',
        gqlFields: 'id ownedOpportunity { edges { node { id } } }',
        ids: [companyId],
      });

      expect(toSortedIds(company.ownedOpportunity)).toEqual([
        companyOwnedOpportunityId,
      ]);
    });
  });

  describe('ONE_TO_MANY', () => {
    let morphFieldId = '';

    const opportunityIds = [v4(), v4()];
    const firstOpportunityPersonIds = [v4(), v4()];
    const firstOpportunityCompanyId = v4();
    const secondOpportunityCompanyId = v4();

    beforeAll(async () => {
      ({ id: morphFieldId } = await createMorphRelationBetweenObjects({
        objectMetadataId: opportunityObjectMetadataId,
        firstTargetObjectMetadataId: personObjectMetadataId,
        secondTargetObjectMetadataId: companyObjectMetadataId,
        type: FieldMetadataType.MORPH_RELATION,
        relationType: RelationType.ONE_TO_MANY,
        name: 'stakeholder',
        targetFieldLabel: 'Stakeholder of',
      }));

      await createRecords({
        objectMetadataSingularName: 'opportunityForMorphRelation',
        objectMetadataPluralName: 'opportunitiesForMorphRelation',
        data: opportunityIds.map((id, index) => ({
          id,
          name: `Opportunity ${index + 1}`,
        })),
      });

      await createRecords({
        objectMetadataSingularName: 'personForMorphRelation',
        objectMetadataPluralName: 'peopleForMorphRelation',
        data: firstOpportunityPersonIds.map((id, index) => ({
          id,
          name: `Stakeholder person ${index + 1}`,
          stakeholderOfId: opportunityIds[0],
        })),
      });

      await createRecords({
        objectMetadataSingularName: 'companyForMorphRelation',
        objectMetadataPluralName: 'companiesForMorphRelation',
        data: [
          {
            id: firstOpportunityCompanyId,
            name: 'Stakeholder company 1',
            stakeholderOfId: opportunityIds[0],
          },
          {
            id: secondOpportunityCompanyId,
            name: 'Stakeholder company 2',
            stakeholderOfId: opportunityIds[1],
          },
        ],
      });
    });

    afterAll(async () => {
      await deleteOneFieldMetadata({
        input: { idToDelete: morphFieldId },
      }).catch(() => {});
    });

    it('should resolve each morph target connection on the source records', async () => {
      const opportunities = await findRecords<{
        id: string;
        stakeholderPeopleForMorphRelation: Connection<{ id: string }>;
        stakeholderCompaniesForMorphRelation: Connection<{ id: string }>;
      }>({
        objectMetadataSingularName: 'opportunityForMorphRelation',
        objectMetadataPluralName: 'opportunitiesForMorphRelation',
        gqlFields: `
          id
          stakeholderPeopleForMorphRelation { edges { node { id } } }
          stakeholderCompaniesForMorphRelation { edges { node { id } } }
        `,
        ids: opportunityIds,
      });

      const stakeholderIdsByOpportunityId = new Map(
        opportunities.map((opportunity) => [
          opportunity.id,
          {
            personIds: toSortedIds(
              opportunity.stakeholderPeopleForMorphRelation,
            ),
            companyIds: toSortedIds(
              opportunity.stakeholderCompaniesForMorphRelation,
            ),
          },
        ]),
      );

      expect(stakeholderIdsByOpportunityId.get(opportunityIds[0])).toEqual({
        personIds: [...firstOpportunityPersonIds].sort(),
        companyIds: [firstOpportunityCompanyId],
      });
      expect(stakeholderIdsByOpportunityId.get(opportunityIds[1])).toEqual({
        personIds: [],
        companyIds: [secondOpportunityCompanyId],
      });
    });

    it('should resolve the inverse many-to-one relation on each target', async () => {
      const people = await findRecords<{
        id: string;
        stakeholderOfId: string;
        stakeholderOf: { id: string; name: string };
      }>({
        objectMetadataSingularName: 'personForMorphRelation',
        objectMetadataPluralName: 'peopleForMorphRelation',
        gqlFields: 'id stakeholderOfId stakeholderOf { id name }',
        ids: firstOpportunityPersonIds,
      });

      expect(people).toHaveLength(firstOpportunityPersonIds.length);

      for (const person of people) {
        expect(person.stakeholderOfId).toBe(opportunityIds[0]);
        expect(person.stakeholderOf).toEqual({
          id: opportunityIds[0],
          name: 'Opportunity 1',
        });
      }
    });
  });
});
