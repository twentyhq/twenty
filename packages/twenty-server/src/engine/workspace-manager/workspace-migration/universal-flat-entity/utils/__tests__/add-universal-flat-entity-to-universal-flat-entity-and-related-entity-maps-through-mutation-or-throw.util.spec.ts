import {
  FieldMetadataType,
  ObjectOpenRecordIn,
  ViewOpenRecordIn,
  ViewType,
} from 'twenty-shared/types';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { addUniversalFlatEntityToUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-and-related-entity-maps-through-mutation-or-throw.util';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';

const createEmptyUniversalFlatEntityMaps = <T>(): UniversalFlatEntityMaps<
  T & { universalIdentifier: string; applicationUniversalIdentifier: string }
> => ({
  byUniversalIdentifier: {},
});

describe('addUniversalFlatEntityToUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow', () => {
  it('should add a view and update related objectMetadata with viewUniversalIdentifier', () => {
    const objectMetadataUniversalIdentifier = 'object-universal-1';
    const fieldMetadataUniversalIdentifier = 'field-universal-1';
    const viewUniversalIdentifier = 'view-universal-1';
    const applicationUniversalIdentifier =
      '20202020-f3ad-452e-b5b6-2d49d3ea88b1';

    const mockUniversalObjectMetadata: MetadataUniversalFlatEntity<'objectMetadata'> =
      {
        universalIdentifier: objectMetadataUniversalIdentifier,
        viewUniversalIdentifiers: [],
        fieldUniversalIdentifiers: [],
        indexMetadataUniversalIdentifiers: [],
        description: 'default flat object metadata description',
        icon: 'icon',
        isActive: true,
        isAuditLogged: true,
        isLabelSyncedWithName: false,
        isRemote: false,
        isSearchable: true,
        isSystem: false,
        isUIEditable: true,
        isUICreatable: true,
        commandMenuItemUniversalIdentifiers: [],
        fieldPermissionUniversalIdentifiers: [],
        rowLevelPermissionRuleUniversalIdentifiers: [],
        navigationMenuItemUniversalIdentifiers: [],
        objectPermissionUniversalIdentifiers: [],
        pageLayoutUniversalIdentifiers: [],
        searchFieldMetadataUniversalIdentifiers: [],
        color: null,
        disabledObjectPermissionActions: null,
        openRecordIn: ObjectOpenRecordIn.USER_CHOICE,
        labelPlural: 'default flat object metadata label plural',
        labelSingular: 'default flat object metadata label singular',
        namePlural: 'defaultflatObjectMetadataNamePlural',
        nameSingular: 'defaultflatObjectMetadataNameSingular',
        shortcut: 'shortcut',
        overrides: null,
        targetTableName: '',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        duplicateCriteria: null,
        applicationUniversalIdentifier,
        labelIdentifierFieldMetadataUniversalIdentifier:
          '20202020-1a62-405c-87fa-4d4fd215851b',
        imageIdentifierFieldMetadataUniversalIdentifier:
          '20202020-9d65-415f-b0e1-216a2e257ea4',
      };

    const mockUniversalFieldMetadata: MetadataUniversalFlatEntity<'fieldMetadata'> =
      {
        universalIdentifier: fieldMetadataUniversalIdentifier,
        objectMetadataUniversalIdentifier,
        type: FieldMetadataType.DATE,
        applicationUniversalIdentifier,
        viewFieldUniversalIdentifiers: [],
        viewFilterUniversalIdentifiers: [],
        calendarViewUniversalIdentifiers: [],
        calendarEndViewUniversalIdentifiers: [],
        mainGroupByFieldMetadataViewUniversalIdentifiers: [],
        kanbanAggregateOperationViewUniversalIdentifiers: [],
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        defaultValue: null,
        options: null,
        morphId: null,
        universalSettings: null,
        formula: null,
        description: 'default flat field metadata description',
        icon: 'icon',
        isActive: true,
        name: 'flatFieldMetadataName',
        label: 'flat field metadata label',
        isNullable: true,
        isUnique: false,
        isUIEditable: true,
        isSystemSideEffect: false,
        disabledFieldPermissionActions: null,
        isSearchable: false,
        isAuditLogged: true,
        fieldPermissionUniversalIdentifiers: [],
        viewSortUniversalIdentifiers: [],
        fieldMetadataOptionUniversalIdentifiers: [],
        rowLevelPermissionPredicateUniversalIdentifiers: [],
        relationRowLevelPermissionPredicateUniversalIdentifiers: [],
        workspaceMemberRowLevelPermissionPredicateUniversalIdentifiers: [],
        searchFieldMetadataUniversalIdentifiers: [],
        isLabelSyncedWithName: false,
        isSystem: false,
        overrides: null,
        relationTargetObjectMetadataUniversalIdentifier: null,
        relationTargetFieldMetadataUniversalIdentifier: null,
      };

    const mockUniversalView: MetadataUniversalFlatEntity<'view'> = {
      universalIdentifier: viewUniversalIdentifier,
      objectMetadataUniversalIdentifier,
      viewFieldUniversalIdentifiers: [],
      viewFilterUniversalIdentifiers: [],
      viewGroupUniversalIdentifiers: [],
      applicationUniversalIdentifier,
      calendarFieldMetadataUniversalIdentifier:
        fieldMetadataUniversalIdentifier,
      calendarEndFieldMetadataUniversalIdentifier:
        fieldMetadataUniversalIdentifier,
      listPinnedFieldMetadataUniversalIdentifier: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      name: 'Test View',
      type: ViewType.TABLE,
      isActive: true,
      isSystemSideEffect: false,
      openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
      calendarLayout: null,
      shouldHideEmptyGroups: false,
      shouldDisplayGroupsAsTabs: false,
      presetFilter: null,
      kanbanColumnWidth: null,
      groupLoadLimit: 20,
      anyFieldFilterValue: null,
      isPrivate: false,
      createdByUserWorkspaceId: null,
      deletedAt: null,
      viewSortUniversalIdentifiers: [],
      navigationMenuItemUniversalIdentifiers: [],
      viewFieldGroupUniversalIdentifiers: [],
      universalOverrides: null,
      icon: 'IconList',
      isCompact: false,
      position: 0,
      key: null,
      kanbanAggregateOperationFieldMetadataUniversalIdentifier: null,
      kanbanAggregateOperation: null,
      mainGroupByFieldMetadataUniversalIdentifier: null,
      viewFilterGroupUniversalIdentifiers: [],
    };

    const flatObjectMetadataMaps =
      createEmptyUniversalFlatEntityMaps<typeof mockUniversalObjectMetadata>();

    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: mockUniversalObjectMetadata,
      universalFlatEntityMapsToMutate: flatObjectMetadataMaps,
    });

    const flatFieldMetadataMaps =
      createEmptyUniversalFlatEntityMaps<typeof mockUniversalFieldMetadata>();

    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: mockUniversalFieldMetadata,
      universalFlatEntityMapsToMutate: flatFieldMetadataMaps,
    });

    const universalFlatEntityAndRelatedMapsToMutate: MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'view'> =
      {
        flatPageLayoutWidgetMaps: createEmptyUniversalFlatEntityMaps(),
        flatFieldMetadataMaps,
        flatObjectMetadataMaps,
        flatViewMaps:
          createEmptyUniversalFlatEntityMaps<typeof mockUniversalView>(),
      };

    addUniversalFlatEntityToUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow(
      {
        metadataName: 'view',
        universalFlatEntity: mockUniversalView,
        universalFlatEntityAndRelatedMapsToMutate,
      },
    );

    expect(
      findFlatEntityByUniversalIdentifier({
        universalIdentifier: viewUniversalIdentifier,
        flatEntityMaps:
          universalFlatEntityAndRelatedMapsToMutate.flatViewMaps as UniversalFlatEntityMaps<FlatView>,
      }),
    ).toMatchObject({
      universalIdentifier: viewUniversalIdentifier,
    });

    const updatedObjectMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier: objectMetadataUniversalIdentifier,
      flatEntityMaps:
        universalFlatEntityAndRelatedMapsToMutate.flatObjectMetadataMaps as UniversalFlatEntityMaps<FlatObjectMetadata>,
    });

    expect(updatedObjectMetadata).toMatchObject({
      viewUniversalIdentifiers: [viewUniversalIdentifier],
    });

    const updatedFieldMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier: fieldMetadataUniversalIdentifier,
      flatEntityMaps:
        universalFlatEntityAndRelatedMapsToMutate.flatFieldMetadataMaps as UniversalFlatEntityMaps<FlatFieldMetadata>,
    });

    expect(updatedFieldMetadata).toMatchObject({
      calendarViewUniversalIdentifiers: [viewUniversalIdentifier],
      calendarEndViewUniversalIdentifiers: [viewUniversalIdentifier],
    });
  });

  it('should throw when related entity is not found', () => {
    const viewUniversalIdentifier = 'view-universal-1';
    const nonExistentObjectMetadataUniversalIdentifier =
      'non-existent-object-universal';
    const applicationUniversalIdentifier =
      '20202020-f3ad-452e-b5b6-2d49d3ea88b1';

    const mockUniversalView: MetadataUniversalFlatEntity<'view'> = {
      universalIdentifier: viewUniversalIdentifier,
      objectMetadataUniversalIdentifier:
        nonExistentObjectMetadataUniversalIdentifier,
      viewFieldUniversalIdentifiers: [],
      viewFilterUniversalIdentifiers: [],
      viewGroupUniversalIdentifiers: [],
      applicationUniversalIdentifier,
      calendarFieldMetadataUniversalIdentifier: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      name: 'Test View',
      calendarEndFieldMetadataUniversalIdentifier: null,
      listPinnedFieldMetadataUniversalIdentifier: null,
      type: ViewType.TABLE,
      isActive: true,
      isSystemSideEffect: false,
      openRecordIn: ViewOpenRecordIn.SIDE_PANEL,
      calendarLayout: null,
      shouldHideEmptyGroups: false,
      shouldDisplayGroupsAsTabs: false,
      presetFilter: null,
      kanbanColumnWidth: null,
      groupLoadLimit: 20,
      anyFieldFilterValue: null,
      isPrivate: false,
      createdByUserWorkspaceId: null,
      deletedAt: null,
      viewSortUniversalIdentifiers: [],
      navigationMenuItemUniversalIdentifiers: [],
      viewFieldGroupUniversalIdentifiers: [],
      universalOverrides: null,
      icon: 'IconList',
      isCompact: false,
      position: 0,
      key: null,
      kanbanAggregateOperationFieldMetadataUniversalIdentifier: null,
      kanbanAggregateOperation: null,
      mainGroupByFieldMetadataUniversalIdentifier: null,
      viewFilterGroupUniversalIdentifiers: [],
    };

    const universalFlatEntityAndRelatedMapsToMutate: MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'view'> =
      {
        flatPageLayoutWidgetMaps: createEmptyUniversalFlatEntityMaps(),
        flatFieldMetadataMaps: createEmptyUniversalFlatEntityMaps(),
        flatObjectMetadataMaps: createEmptyUniversalFlatEntityMaps(),
        flatViewMaps:
          createEmptyUniversalFlatEntityMaps<typeof mockUniversalView>(),
      };

    expect(() =>
      addUniversalFlatEntityToUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow(
        {
          metadataName: 'view',
          universalFlatEntity: mockUniversalView,
          universalFlatEntityAndRelatedMapsToMutate,
        },
      ),
    ).toThrow(
      new FlatEntityMapsException(
        `Could not find flat entity with universal identifier ${nonExistentObjectMetadataUniversalIdentifier}`,
        FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
      ),
    );
  });
});
