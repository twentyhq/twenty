import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { In } from 'typeorm';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { WorkflowRecordEventRelationEnricherWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-record-event-relation-enricher.workspace-service';

const WORKSPACE_ID = 'workspace-id';
const PERSON_OBJECT_ID = 'person-object-id';
const COMPANY_OBJECT_ID = 'company-object-id';

const COMPANY_OBJECT = getFlatObjectMetadataMock({
  id: COMPANY_OBJECT_ID,
  universalIdentifier: COMPANY_OBJECT_ID,
  nameSingular: 'company',
});

const NAME_FIELD = getFlatFieldMetadataMock({
  id: 'name-field-id',
  universalIdentifier: 'name-field-id',
  objectMetadataId: PERSON_OBJECT_ID,
  type: FieldMetadataType.TEXT,
  name: 'name',
});

const COMPANY_FIELD = getFlatFieldMetadataMock({
  id: 'company-field-id',
  universalIdentifier: 'company-field-id',
  objectMetadataId: PERSON_OBJECT_ID,
  type: FieldMetadataType.RELATION,
  name: 'company',
  settings: { relationType: RelationType.MANY_TO_ONE },
  relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
});

const PERSON_OBJECT = getFlatObjectMetadataMock({
  id: PERSON_OBJECT_ID,
  universalIdentifier: PERSON_OBJECT_ID,
  nameSingular: 'person',
  fieldIds: [NAME_FIELD.id, COMPANY_FIELD.id],
});

const OBJECT_METADATA_INFO = {
  flatObjectMetadata: PERSON_OBJECT,
  flatObjectMetadataMaps: {
    byUniversalIdentifier: {
      [PERSON_OBJECT_ID]: PERSON_OBJECT,
      [COMPANY_OBJECT_ID]: COMPANY_OBJECT,
    },
    universalIdentifierById: {
      [PERSON_OBJECT_ID]: PERSON_OBJECT_ID,
      [COMPANY_OBJECT_ID]: COMPANY_OBJECT_ID,
    },
    universalIdentifiersByApplicationId: {},
  },
  flatFieldMetadataMaps: {
    byUniversalIdentifier: {
      [NAME_FIELD.id]: NAME_FIELD,
      [COMPANY_FIELD.id]: COMPANY_FIELD,
    },
    universalIdentifierById: {
      [NAME_FIELD.id]: NAME_FIELD.id,
      [COMPANY_FIELD.id]: COMPANY_FIELD.id,
    },
    universalIdentifiersByApplicationId: {},
  },
};

const ACME = { id: 'acme-id', name: 'Acme' };
const GLOBEX = { id: 'globex-id', name: 'Globex' };

const buildPerson = (companyId: string | null) => ({
  id: 'alice-id',
  name: 'Alice',
  companyId,
});

const buildBatch = (
  action: string,
  properties: Record<string, unknown>,
): WorkspaceEventBatch<ObjectRecordEvent> => ({
  name: `person.${action}`,
  workspaceId: WORKSPACE_ID,
  objectMetadata: PERSON_OBJECT,
  events: [{ recordId: 'alice-id', properties } as ObjectRecordEvent],
});

describe('WorkflowRecordEventRelationEnricherWorkspaceService', () => {
  let getRepositoryWithoutPermissionChecks: jest.Mock;
  let findRelatedRecords: jest.Mock;
  let getObjectMetadataInfo: jest.Mock;
  let service: WorkflowRecordEventRelationEnricherWorkspaceService;

  beforeEach(() => {
    findRelatedRecords = jest.fn().mockResolvedValue([ACME, GLOBEX]);
    getRepositoryWithoutPermissionChecks = jest
      .fn()
      .mockReturnValue({ find: findRelatedRecords });
    getObjectMetadataInfo = jest.fn().mockResolvedValue(OBJECT_METADATA_INFO);

    service = new WorkflowRecordEventRelationEnricherWorkspaceService(
      {
        executeInWorkspaceContext: jest.fn((callback: () => Promise<void>) =>
          callback(),
        ),
        getRepositoryWithoutPermissionChecks,
      } as never,
      { getObjectMetadataInfo } as never,
    );
  });

  it.each(['created', 'restored'])(
    'should add the related records to the record of a %s event',
    async (action) => {
      const { events } = await service.enrich(
        buildBatch(action, { after: buildPerson(ACME.id) }),
      );

      expect(events[0].properties).toEqual({
        after: { ...buildPerson(ACME.id), company: ACME },
      });
      expect(getObjectMetadataInfo).toHaveBeenCalledWith(
        'person',
        WORKSPACE_ID,
      );
      expect(getRepositoryWithoutPermissionChecks).toHaveBeenCalledWith(
        'company',
      );
      expect(findRelatedRecords).toHaveBeenCalledWith({
        where: { id: In([ACME.id]) },
      });
    },
  );

  it('should add the related records to both records of an updated event', async () => {
    const { events } = await service.enrich(
      buildBatch('updated', {
        before: buildPerson(ACME.id),
        after: buildPerson(GLOBEX.id),
      }),
    );

    expect(events[0].properties).toEqual({
      before: { ...buildPerson(ACME.id), company: ACME },
      after: { ...buildPerson(GLOBEX.id), company: GLOBEX },
    });
  });

  it.each(['deleted', 'destroyed'])(
    'should add the related records to the record of a %s event',
    async (action) => {
      const { events } = await service.enrich(
        buildBatch(action, { before: buildPerson(ACME.id) }),
      );

      expect(events[0].properties).toEqual({
        before: { ...buildPerson(ACME.id), company: ACME },
      });
    },
  );

  it('should return an upserted batch untouched', async () => {
    const batch = buildBatch('upserted', { after: buildPerson(ACME.id) });

    await expect(service.enrich(batch)).resolves.toBe(batch);

    expect(findRelatedRecords).not.toHaveBeenCalled();
  });

  it('should not read related records when no record has the relation', async () => {
    const { events } = await service.enrich(
      buildBatch('created', { after: buildPerson(null) }),
    );

    expect(findRelatedRecords).not.toHaveBeenCalled();
    expect(events[0].properties).toEqual({ after: buildPerson(null) });
  });

  it('should leave the batch it was given as it was', async () => {
    const batch = buildBatch('created', { after: buildPerson(ACME.id) });

    const enrichedBatch = await service.enrich(batch);

    expect(enrichedBatch).not.toBe(batch);
    expect(batch).toEqual(
      buildBatch('created', { after: buildPerson(ACME.id) }),
    );
  });
});
