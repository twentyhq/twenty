import { Test } from '@nestjs/testing';
import {
  FieldMetadataType,
  FileFolder,
  RelationType,
} from 'twenty-shared/types';

import { CommonResultGettersService } from 'src/engine/api/common/common-result-getters/common-result-getters.service';
import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const buildFlatEntityMaps = <
  TFlatEntity extends FlatFieldMetadata | FlatObjectMetadata,
>(
  flatEntities: TFlatEntity[],
): FlatEntityMaps<TFlatEntity> =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

const attachmentsField = getFlatFieldMetadataMock({
  universalIdentifier: 'company-attachments',
  objectMetadataId: 'company',
  type: FieldMetadataType.RELATION,
  name: 'attachments',
  settings: { relationType: RelationType.ONE_TO_MANY },
  relationTargetObjectMetadataId: 'attachment',
});

const fileField = getFlatFieldMetadataMock({
  universalIdentifier: 'attachment-file',
  objectMetadataId: 'attachment',
  type: FieldMetadataType.FILES,
  name: 'file',
});

const targetAttachmentField = getFlatFieldMetadataMock({
  universalIdentifier: 'note-target-target-attachment',
  objectMetadataId: 'noteTarget',
  type: FieldMetadataType.MORPH_RELATION,
  name: 'targetAttachment',
  morphId: 'note-target-target',
  settings: { relationType: RelationType.MANY_TO_ONE },
  relationTargetObjectMetadataId: 'attachment',
});

const company = getFlatObjectMetadataMock({
  id: 'company',
  universalIdentifier: 'company',
  nameSingular: 'company',
  fieldIds: [attachmentsField.id],
});

const noteTarget = getFlatObjectMetadataMock({
  id: 'noteTarget',
  universalIdentifier: 'noteTarget',
  nameSingular: 'noteTarget',
  fieldIds: [targetAttachmentField.id],
});

const attachment = getFlatObjectMetadataMock({
  id: 'attachment',
  universalIdentifier: 'attachment',
  nameSingular: 'attachment',
  fieldIds: [fileField.id],
});

describe('CommonResultGettersService', () => {
  let service: CommonResultGettersService;
  let signFileByIdUrl: jest.Mock;

  beforeEach(async () => {
    signFileByIdUrl = jest.fn().mockResolvedValue('signed-url');
    const module = await Test.createTestingModule({
      providers: [
        CommonResultGettersService,
        { provide: FileUrlService, useValue: { signFileByIdUrl } },
      ],
    }).compile();

    service = module.get(CommonResultGettersService);
  });

  it('signs files of records loaded under an aliased relation', async () => {
    const processedRecord = await service.processRecord({
      record: {
        id: 'company-1',
        files: [
          {
            id: 'attachment-1',
            file: [{ fileId: 'file-1', label: 'a.png', extension: 'png' }],
          },
        ],
      },
      flatObjectMetadata: company,
      flatObjectMetadataMaps: buildFlatEntityMaps([company, attachment]),
      flatFieldMetadataMaps: buildFlatEntityMaps([attachmentsField, fileField]),
      workspaceId: 'workspace-id',
      selection: {
        columns: {},
        aggregates: {},
        relations: {
          files: {
            fieldName: 'attachments',
            selection: { columns: {}, aggregates: {}, relations: {} },
          },
        },
      },
    });

    expect(processedRecord.files).toEqual([
      {
        id: 'attachment-1',
        file: [
          {
            fileId: 'file-1',
            label: 'a.png',
            extension: 'png',
            url: 'signed-url',
          },
        ],
      },
    ]);
    expect(signFileByIdUrl).toHaveBeenCalledTimes(1);
    expect(signFileByIdUrl).toHaveBeenCalledWith({
      fileId: 'file-1',
      workspaceId: 'workspace-id',
      fileFolder: FileFolder.FilesField,
    });
  });

  it('signs files of records loaded under a morph relation', async () => {
    const processedRecord = await service.processRecord({
      record: {
        id: 'note-target-1',
        targetAttachment: {
          id: 'attachment-1',
          file: [{ fileId: 'file-1', label: 'a.png', extension: 'png' }],
        },
      },
      flatObjectMetadata: noteTarget,
      flatObjectMetadataMaps: buildFlatEntityMaps([noteTarget, attachment]),
      flatFieldMetadataMaps: buildFlatEntityMaps([
        targetAttachmentField,
        fileField,
      ]),
      workspaceId: 'workspace-id',
      selection: {
        columns: {},
        aggregates: {},
        relations: {
          targetAttachment: {
            fieldName: 'targetAttachment',
            selection: { columns: {}, aggregates: {}, relations: {} },
          },
        },
      },
    });

    expect(processedRecord.targetAttachment).toEqual({
      id: 'attachment-1',
      file: [
        {
          fileId: 'file-1',
          label: 'a.png',
          extension: 'png',
          url: 'signed-url',
        },
      ],
    });
    expect(signFileByIdUrl).toHaveBeenCalledTimes(1);
    expect(signFileByIdUrl).toHaveBeenCalledWith({
      fileId: 'file-1',
      workspaceId: 'workspace-id',
      fileFolder: FileFolder.FilesField,
    });
  });
});
