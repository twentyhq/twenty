import { Test } from '@nestjs/testing';

import { FieldMetadataType } from 'twenty-shared/types';

import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FilesFieldService } from 'src/engine/core-modules/file/files-field/services/files-field.service';
import { RecordFilesResolverService } from 'src/engine/core-modules/tool-provider/services/record-files-resolver.service';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getWorkspaceScopedRepositoryToken } from 'src/engine/twenty-orm/workspace-scoped-repository/get-workspace-scoped-repository-token.util';

const COMPANY_ID = '20202020-0000-4000-8000-000000000001';
const CHAT_FILE_ID = 'chat-file-id';
const COPIED_FILE_ID = 'copied-file-id';

const buildField = ({
  name,
  type,
}: {
  name: string;
  type: FieldMetadataType;
}): FlatFieldMetadata =>
  getFlatFieldMetadataMock({
    universalIdentifier: `${COMPANY_ID}-${name}`,
    objectMetadataId: COMPANY_ID,
    type,
    name,
  });

const AVATAR_FIELD = buildField({
  name: 'logo',
  type: FieldMetadataType.AVATAR,
});
const FILES_FIELD = buildField({
  name: 'documents',
  type: FieldMetadataType.FILES,
});

const COMPANY = getFlatObjectMetadataMock({
  universalIdentifier: COMPANY_ID,
  id: COMPANY_ID,
  nameSingular: 'company',
  fieldIds: [AVATAR_FIELD.id, FILES_FIELD.id],
});

const buildMaps = <TFlatEntity extends FlatObjectMetadata | FlatFieldMetadata>(
  flatEntities: TFlatEntity[],
): FlatEntityMaps<TFlatEntity> =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

describe('RecordFilesResolverService', () => {
  const copyFileIntoFilesField = jest.fn();
  let service: RecordFilesResolverService;

  const resolveRecord = (record: Record<string, unknown>) =>
    service.resolveRecordsInput({
      objectNameSingular: 'company',
      records: [record],
      workspaceId: 'workspace-id',
    });

  beforeEach(async () => {
    jest.clearAllMocks();
    copyFileIntoFilesField.mockResolvedValue({ id: COPIED_FILE_ID });

    const module = await Test.createTestingModule({
      providers: [
        RecordFilesResolverService,
        {
          provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
          useValue: {
            getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
              flatObjectMetadataMaps: buildMaps([COMPANY]),
              flatFieldMetadataMaps: buildMaps([AVATAR_FIELD, FILES_FIELD]),
            }),
          },
        },
        { provide: FilesFieldService, useValue: { copyFileIntoFilesField } },
        {
          provide: getWorkspaceScopedRepositoryToken(FileEntity),
          useValue: {
            find: jest
              .fn()
              .mockResolvedValue([
                { id: CHAT_FILE_ID, path: `agent-chat/${CHAT_FILE_ID}.png` },
              ]),
          },
        },
      ],
    }).compile();

    service = module.get(RecordFilesResolverService);
  });

  it('should copy an uploaded file into a files field', async () => {
    const { records, notes } = await resolveRecord({
      documents: [{ fileId: CHAT_FILE_ID, label: 'contract.pdf' }],
    });

    expect(copyFileIntoFilesField).toHaveBeenCalledWith({
      fileId: CHAT_FILE_ID,
      workspaceId: 'workspace-id',
      fieldMetadataId: FILES_FIELD.id,
    });
    expect(records).toEqual([
      { documents: [{ fileId: COPIED_FILE_ID, label: 'contract.pdf' }] },
    ]);
    expect(notes).toHaveLength(1);
  });

  it('should copy an uploaded image into an avatar field and keep its other sub-fields', async () => {
    const { records } = await resolveRecord({
      logo: {
        backgroundColor: 'blue',
        files: [{ fileId: CHAT_FILE_ID, label: 'logo.png' }],
      },
    });

    expect(copyFileIntoFilesField).toHaveBeenCalledWith({
      fileId: CHAT_FILE_ID,
      workspaceId: 'workspace-id',
      fieldMetadataId: AVATAR_FIELD.id,
    });
    expect(records).toEqual([
      {
        logo: {
          backgroundColor: 'blue',
          files: [{ fileId: COPIED_FILE_ID, label: 'logo.png' }],
        },
      },
    ]);
  });

  it('should leave an avatar without an image as it is', async () => {
    const record = { logo: { iconName: 'IconRocket' } };

    const { records, notes } = await resolveRecord(record);

    expect(copyFileIntoFilesField).not.toHaveBeenCalled();
    expect(records).toEqual([record]);
    expect(notes).toEqual([]);
  });
});
