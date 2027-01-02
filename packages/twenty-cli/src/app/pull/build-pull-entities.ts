import {
  FIELD_ENUM_BINDINGS,
  INDEX_ENUM_BINDINGS,
  NAVIGATION_MENU_ITEM_ENUM_BINDINGS,
  PAGE_LAYOUT_WIDGET_ENUM_BINDINGS,
  OBJECT_ENUM_BINDINGS,
  PAGE_LAYOUT_ENUM_BINDINGS,
  PAGE_LAYOUT_TAB_ENUM_BINDINGS,
  VIEW_ENUM_BINDINGS,
  VIEW_FIELD_ENUM_BINDINGS,
  WORKFLOW_ENUM_BINDINGS,
  buildRoleEnumBindings,
  type EnumBinding,
} from '@/app/pull/write-define-file';
import {
  buildIndexFileBaseName,
  buildViewFieldFileBaseName,
  type FieldLocation,
  toFileBaseName,
} from '@/app/pull/pull-file-base-name';
import { ENTITY_KEY_BY_KIND } from '@/app/pull/entity-key-by-kind.constant';
import { stripGraphqlTypename } from '@/app/pull/strip-graphql-typename';
import { kebabCase } from '@/app/pull/kebab-case';
import {
  normalizeNavigationMenuItemManifest,
  type Manifest,
} from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { fromApplicationManifestToApplicationConfig } from '@/app/pull/from-application-manifest-to-application-config';
import { fromRoleManifestToRoleConfig } from '@/app/pull/from-role-manifest-to-role-config';
import { buildPullFieldFileName } from '@/app/pull/build-pull-field-file-name';
import { buildPullNavigationMenuItemFileName } from '@/app/pull/build-pull-navigation-menu-item-file-name';
import { getObjectNameForPullFile } from '@/app/pull/get-object-name-for-pull-file';
import { getPageLayoutNameForPullFile } from '@/app/pull/get-page-layout-name-for-pull-file';
import { getNavigationFolderNameForPullFile } from '@/app/pull/get-navigation-folder-name-for-pull-file';
import { capitalize, isDefined } from 'twenty-shared/utils';
import { type ScannedSourceFile } from '@/app/source/scan-project-source-files';

export const PULL_ENTITY_KINDS = [
  'application',
  'frontComponent',
  'logicFunction',
  'object',
  'field',
  'index',
  'permissionFlag',
  'role',
  'view',
  'viewField',
  'pageLayout',
  'pageLayoutTab',
  'navigationMenuItem',
  'pageLayoutWidget',
  'workflow',
  'skill',
  'agent',
  'validationRule',
  'relatedRecordPath',
  'inboxChannel',
] as const;

export type PullEntityKind = (typeof PULL_ENTITY_KINDS)[number];

export type PullEntity = {
  kind: PullEntityKind;
  universalIdentifier: string;
  definer: string;
  config: unknown;
  enumBindings: EnumBinding[];
  defaultFolder: string;
  fileSuffix: string;
  fileBaseName: string;
  parentName: string | null;
};

export type SkippedPullEntity = {
  kind: PullEntityKind;
  universalIdentifier: string;
  reason: string;
};

const ENUM_BINDINGS_BY_KIND: Partial<Record<PullEntityKind, EnumBinding[]>> = {
  object: OBJECT_ENUM_BINDINGS,
  field: FIELD_ENUM_BINDINGS,
  index: INDEX_ENUM_BINDINGS,
  view: VIEW_ENUM_BINDINGS,
  viewField: VIEW_FIELD_ENUM_BINDINGS,
  pageLayout: PAGE_LAYOUT_ENUM_BINDINGS,
  pageLayoutTab: PAGE_LAYOUT_TAB_ENUM_BINDINGS,
  navigationMenuItem: NAVIGATION_MENU_ITEM_ENUM_BINDINGS,
  pageLayoutWidget: PAGE_LAYOUT_WIDGET_ENUM_BINDINGS,
  workflow: WORKFLOW_ENUM_BINDINGS,
};

const buildPullEntity = ({
  kind,
  universalIdentifier,
  config,
  fileNameSegments = [],
  fileBaseName = toFileBaseName({
    segments: fileNameSegments,
    universalIdentifier,
  }),
  parentName = null,
  definer = `define${capitalize(kind)}`,
  enumBindings = ENUM_BINDINGS_BY_KIND[kind] ?? [],
}: {
  kind: Exclude<PullEntityKind, 'application'>;
  universalIdentifier: string;
  config: unknown;
  fileNameSegments?: string[];
  fileBaseName?: string;
  parentName?: string | null;
  definer?: string;
  enumBindings?: EnumBinding[];
}): PullEntity => ({
  kind,
  universalIdentifier,
  definer,
  config,
  enumBindings,
  defaultFolder: `src/${kebabCase(ENTITY_KEY_BY_KIND[kind])}`,
  fileSuffix: `.${kebabCase(kind)}.ts`,
  fileBaseName,
  parentName,
});

export const buildPullEntities = ({
  manifest,
  sourceFileByUniversalIdentifier = new Map(),
  systemPermissionFlag = SystemPermissionFlag,
}: {
  manifest: Manifest;
  sourceFileByUniversalIdentifier?: ReadonlyMap<string, ScannedSourceFile>;
  systemPermissionFlag?: Record<string, string>;
}): { entities: PullEntity[]; skipped: SkippedPullEntity[] } => {
  const applicationUniversalIdentifier =
    manifest.application.universalIdentifier;
  const entities: PullEntity[] = [
    {
      kind: 'application',
      universalIdentifier: applicationUniversalIdentifier,
      definer: 'defineApplication',
      config: fromApplicationManifestToApplicationConfig(manifest),
      enumBindings: [],
      defaultFolder: 'src',
      fileSuffix: '.config.ts',
      fileBaseName: 'application',
      parentName: null,
    },
  ];
  const skipped: SkippedPullEntity[] = [];
  const addEntity = (entity: Parameters<typeof buildPullEntity>[0]) =>
    entities.push(buildPullEntity(entity));
  const getObjectName = (objectUniversalIdentifier: string | undefined) =>
    isDefined(objectUniversalIdentifier)
      ? getObjectNameForPullFile({ objectUniversalIdentifier, manifest })
      : null;

  const writtenObjectUniversalIdentifiers = new Set<string>();
  const fieldLocationByUniversalIdentifier = new Map<string, FieldLocation>();
  const standaloneFields = [...(manifest.fields ?? [])];

  for (const object of manifest.objects ?? []) {
    const { universalIdentifier, nameSingular } = object;
    const inlineFields = [];

    for (const field of object.fields ?? []) {
      fieldLocationByUniversalIdentifier.set(field.universalIdentifier, {
        objectName: nameSingular,
        fieldName: field.name,
      });
      if (
        sourceFileByUniversalIdentifier.get(
          field.universalIdentifier.toLowerCase(),
        )?.entityKey === 'fields'
      ) {
        standaloneFields.push({
          ...field,
          objectUniversalIdentifier: universalIdentifier,
        });
      } else {
        inlineFields.push(field);
      }
    }

    writtenObjectUniversalIdentifiers.add(universalIdentifier);

    addEntity({
      kind: 'object',
      universalIdentifier,
      config: { ...object, fields: inlineFields },
      fileBaseName: kebabCase(nameSingular),
    });
  }

  for (const field of standaloneFields) {
    const { universalIdentifier, name: fieldName } = field;
    const objectName = getObjectName(field.objectUniversalIdentifier);

    fieldLocationByUniversalIdentifier.set(universalIdentifier, {
      objectName,
      fieldName,
    });

    addEntity({
      kind: 'field',
      universalIdentifier,
      config: field,
      fileBaseName: buildPullFieldFileName({
        objectName,
        fieldName,
        fieldUniversalIdentifier: universalIdentifier,
      }),
      parentName: objectName,
    });
  }

  for (const index of manifest.indexes ?? []) {
    const { universalIdentifier, objectUniversalIdentifier } = index;

    if (!writtenObjectUniversalIdentifiers.has(objectUniversalIdentifier)) {
      skipped.push({
        kind: 'index',
        universalIdentifier,
        reason: 'its object is not part of the written source',
      });
      continue;
    }

    const objectName = getObjectName(objectUniversalIdentifier);

    addEntity({
      kind: 'index',
      universalIdentifier,
      config: index,
      fileBaseName: buildIndexFileBaseName({
        indexManifest: index,
        objectName,
        fieldLocationByUniversalIdentifier,
      }),
      parentName: objectName,
    });
  }

  for (const validationRule of manifest.validationRules ?? []) {
    addEntity({
      kind: 'validationRule',
      universalIdentifier: validationRule.universalIdentifier,
      config: validationRule,
      fileNameSegments: [validationRule.name],
      parentName: getObjectName(validationRule.objectUniversalIdentifier),
    });
  }

  for (const permissionFlag of manifest.permissionFlags ?? []) {
    addEntity({
      kind: 'permissionFlag',
      universalIdentifier: permissionFlag.universalIdentifier,
      config: permissionFlag,
      fileNameSegments: [permissionFlag.key],
    });
  }

  for (const roleManifest of manifest.roles ?? []) {
    addEntity({
      kind: 'role',
      universalIdentifier: roleManifest.universalIdentifier,
      definer:
        roleManifest.universalIdentifier ===
        manifest.application.defaultRoleUniversalIdentifier
          ? 'defineApplicationRole'
          : 'defineRole',
      config: fromRoleManifestToRoleConfig({
        roleManifest,
        applicationUniversalIdentifier,
      }),
      enumBindings: buildRoleEnumBindings(systemPermissionFlag),
      fileNameSegments: [roleManifest.label],
    });
  }

  for (const view of manifest.views ?? []) {
    addEntity({
      kind: 'view',
      universalIdentifier: view.universalIdentifier,
      config: view,
      fileNameSegments: [view.name],
      parentName: getObjectName(view.objectUniversalIdentifier),
    });
  }

  for (const viewFieldManifest of manifest.viewFields ?? []) {
    addEntity({
      kind: 'viewField',
      universalIdentifier: viewFieldManifest.universalIdentifier,
      config: viewFieldManifest,
      fileBaseName: buildViewFieldFileBaseName({
        viewFieldManifest,
        fieldLocationByUniversalIdentifier,
      }),
    });
  }

  for (const pageLayout of manifest.pageLayouts ?? []) {
    addEntity({
      kind: 'pageLayout',
      universalIdentifier: pageLayout.universalIdentifier,
      config: stripGraphqlTypename(pageLayout),
      fileNameSegments: [pageLayout.name],
      parentName: getObjectName(pageLayout.objectUniversalIdentifier),
    });
  }

  for (const pageLayoutTab of manifest.pageLayoutTabs ?? []) {
    const { universalIdentifier, pageLayoutUniversalIdentifier } =
      pageLayoutTab;

    if (!isDefined(pageLayoutUniversalIdentifier)) {
      skipped.push({
        kind: 'pageLayoutTab',
        universalIdentifier,
        reason: 'it does not name the page layout it belongs to',
      });
      continue;
    }

    addEntity({
      kind: 'pageLayoutTab',
      universalIdentifier,
      config: stripGraphqlTypename(pageLayoutTab),
      fileNameSegments: [pageLayoutTab.title],
      parentName: getPageLayoutNameForPullFile({
        pageLayoutUniversalIdentifier,
        manifest,
      }),
    });
  }

  for (const navigationMenuItemManifest of manifest.navigationMenuItems ?? []) {
    const { parentUniversalIdentifier } = normalizeNavigationMenuItemManifest(
      navigationMenuItemManifest,
    );

    addEntity({
      kind: 'navigationMenuItem',
      universalIdentifier: navigationMenuItemManifest.universalIdentifier,
      config: navigationMenuItemManifest,
      fileBaseName: buildPullNavigationMenuItemFileName({
        navigationMenuItemManifest,
        manifest,
      }),
      parentName: isDefined(parentUniversalIdentifier)
        ? getNavigationFolderNameForPullFile({
            parentUniversalIdentifier,
            manifest,
          })
        : null,
    });
  }

  for (const pageLayoutWidget of manifest.pageLayoutWidgets ?? []) {
    addEntity({
      kind: 'pageLayoutWidget',
      universalIdentifier: pageLayoutWidget.universalIdentifier,
      config: stripGraphqlTypename(pageLayoutWidget),
      fileNameSegments: [pageLayoutWidget.title],
      parentName: getObjectName(pageLayoutWidget.objectUniversalIdentifier),
    });
  }

  for (const { kind, definitions } of [
    { kind: 'workflow', definitions: manifest.workflows },
    { kind: 'skill', definitions: manifest.skills },
    { kind: 'relatedRecordPath', definitions: manifest.relatedRecordPaths },
    { kind: 'inboxChannel', definitions: manifest.inboxChannels },
    { kind: 'agent', definitions: manifest.agents },
  ] as const) {
    for (const definition of definitions ?? []) {
      addEntity({
        kind,
        universalIdentifier: definition.universalIdentifier,
        config: definition,
        fileNameSegments: 'name' in definition ? [definition.name] : [],
      });
    }
  }

  return { entities, skipped };
};
