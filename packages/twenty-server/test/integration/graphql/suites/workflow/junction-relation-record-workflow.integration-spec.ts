import { randomUUID } from 'crypto';

import { runWorkflowActionStep } from 'test/integration/graphql/suites/workflow/utils/run-workflow-action-step.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyManyOperationFactory } from 'test/integration/graphql/utils/destroy-many-operation-factory.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';

const NOTE_TITLE = `Junction workflow note ${randomUUID()}`;

type NoteTargetNode = {
  targetPersonId: string | null;
  targetCompanyId: string | null;
};

const findNoteTargets = async (noteId: string): Promise<NoteTargetNode[]> => {
  const response = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'noteTarget',
      objectMetadataPluralName: 'noteTargets',
      gqlFields: 'targetPersonId targetCompanyId',
      filter: { noteId: { eq: noteId } },
    }),
  );

  return response.body.data.noteTargets.edges.map(
    ({ node }: { node: NoteTargetNode }) => node,
  );
};

const findNoteIdByTitle = async (): Promise<string> => {
  const response = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'note',
      objectMetadataPluralName: 'notes',
      gqlFields: 'id',
      filter: { title: { eq: NOTE_TITLE } },
    }),
  );

  return response.body.data.notes.edges[0].node.id;
};

describe('Workflow record steps writing a junction relation field', () => {
  let personId: string;
  let companyId: string;
  let otherCompanyId: string;
  let objectMetadataIdByName: Record<string, string>;

  beforeAll(async () => {
    const { objects } = await findManyObjectMetadata<{
      id: string;
      nameSingular: string;
    }>({
      expectToFail: false,
      input: { filter: {}, paging: { first: 1000 } },
      gqlFields: 'id nameSingular',
    });

    objectMetadataIdByName = Object.fromEntries(
      objects.map(({ id, nameSingular }) => [nameSingular, id]),
    );

    const person = await createOneOperation({
      objectMetadataSingularName: 'person',
      input: { name: { firstName: 'Junction', lastName: 'Person' } },
    });

    const company = await createOneOperation({
      objectMetadataSingularName: 'company',
      input: { name: `Junction Company ${randomUUID()}` },
    });

    const otherCompany = await createOneOperation({
      objectMetadataSingularName: 'company',
      input: { name: `Junction Company ${randomUUID()}` },
    });

    personId = person.data.createOneResponse.id;
    companyId = company.data.createOneResponse.id;
    otherCompanyId = otherCompany.data.createOneResponse.id;
  });

  afterAll(async () => {
    await makeGraphqlApiRequest(
      destroyManyOperationFactory({
        objectMetadataSingularName: 'note',
        objectMetadataPluralName: 'notes',
        gqlFields: 'id',
        filter: { title: { eq: NOTE_TITLE } },
      }),
    );

    await makeGraphqlApiRequest(
      destroyManyOperationFactory({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        gqlFields: 'id',
        filter: { id: { eq: personId } },
      }),
    );

    await makeGraphqlApiRequest(
      destroyManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        filter: { id: { in: [companyId, otherCompanyId] } },
      }),
    );
  });

  it('creates a note linked to a person, then replaces its links with a company', async () => {
    const createRun = await runWorkflowActionStep({
      name: 'Create a linked note',
      stepType: 'CREATE_RECORD',
      input: {
        objectName: 'note',
        objectRecord: {
          title: NOTE_TITLE,
          noteTargets: [
            {
              target: {
                targetObjectMetadataId: objectMetadataIdByName.person,
                id: personId,
              },
            },
          ],
        },
      },
    });

    expect(createRun.stepError).toBeUndefined();
    expect(createRun.stepStatus).toBe('SUCCESS');

    const noteId = await findNoteIdByTitle();

    expect(await findNoteTargets(noteId)).toEqual([
      { targetPersonId: personId, targetCompanyId: null },
    ]);

    const updateRun = await runWorkflowActionStep({
      name: 'Relink the note',
      stepType: 'UPDATE_RECORD',
      input: {
        objectName: 'note',
        objectRecordId: noteId,
        fieldsToUpdate: ['noteTargets'],
        objectRecord: {
          noteTargets: [
            {
              target: {
                targetObjectMetadataId: objectMetadataIdByName.company,
                id: companyId,
              },
            },
          ],
        },
      },
    });

    expect(updateRun.stepError).toBeUndefined();
    expect(updateRun.stepStatus).toBe('SUCCESS');
    expect(updateRun.stepResult).toMatchObject({ id: noteId });
    expect(await findNoteTargets(noteId)).toEqual([
      { targetPersonId: null, targetCompanyId: companyId },
    ]);
  }, 120000);

  it('links every record of a target that resolves to a list of records', async () => {
    const noteId = await findNoteIdByTitle();

    const updateRun = await runWorkflowActionStep({
      name: 'Link the note to a list of companies',
      stepType: 'UPDATE_RECORD',
      input: {
        objectName: 'note',
        objectRecordId: noteId,
        fieldsToUpdate: ['noteTargets'],
        objectRecord: {
          noteTargets: [
            {
              target: {
                targetObjectMetadataId: objectMetadataIdByName.company,
                id: [{ id: companyId }, { id: otherCompanyId }],
              },
            },
          ],
        },
      },
    });

    expect(updateRun.stepError).toBeUndefined();
    expect(updateRun.stepStatus).toBe('SUCCESS');
    expect(
      (await findNoteTargets(noteId)).map(
        ({ targetCompanyId }) => targetCompanyId,
      ),
    ).toEqual(expect.arrayContaining([companyId, otherCompanyId]));
    expect(await findNoteTargets(noteId)).toHaveLength(2);
  }, 120000);
});
