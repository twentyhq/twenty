import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import { type UniversalCreateObjectAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object/types/workspace-migration-object-action.type';
import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { type WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';

export type IdByUniversalIdentifierByMetadataName = {
  [P in AllMetadataName]?: Record<string, string>;
};

const buildFieldIdByUniversalIdentifierForObjectAction = ({
  action,
  fieldMetadataIdByUniversalIdentifier,
}: {
  action: UniversalCreateObjectAction;
  fieldMetadataIdByUniversalIdentifier: Record<string, string>;
}): Record<string, string> | undefined => {
  const fieldIdByUniversalIdentifier = {
    ...action.fieldIdByUniversalIdentifier,
  };

  for (const universalFlatFieldMetadata of action.universalFlatFieldMetadatas) {
    const { universalIdentifier } = universalFlatFieldMetadata;
    const providedFieldId =
      fieldMetadataIdByUniversalIdentifier[universalIdentifier];

    if (isDefined(providedFieldId)) {
      fieldIdByUniversalIdentifier[universalIdentifier] = providedFieldId;
    } else if (!isDefined(fieldIdByUniversalIdentifier[universalIdentifier])) {
      fieldIdByUniversalIdentifier[universalIdentifier] = v4();
    }
  }

  if (Object.keys(fieldIdByUniversalIdentifier).length === 0) {
    return undefined;
  }

  return fieldIdByUniversalIdentifier;
};

const buildFieldIdByUniversalIdentifierForFieldActions = ({
  actions,
  providedFieldIdByUniversalIdentifier,
}: {
  actions: WorkspaceMigration['actions'];
  providedFieldIdByUniversalIdentifier?: Record<string, string>;
}): Record<string, string> | undefined => {
  const fieldIdByUniversalIdentifier = {
    ...providedFieldIdByUniversalIdentifier,
  };

  const setFieldIdIfMissing = ({
    universalIdentifier,
    fallbackId,
  }: {
    universalIdentifier: string;
    fallbackId?: string;
  }) => {
    if (isDefined(fieldIdByUniversalIdentifier[universalIdentifier])) {
      return;
    }

    fieldIdByUniversalIdentifier[universalIdentifier] = fallbackId ?? v4();
  };

  for (const action of actions) {
    if (action.type !== 'create' || action.metadataName !== 'fieldMetadata') {
      continue;
    }

    for (const { universalIdentifier } of action.flatEntities) {
      setFieldIdIfMissing({
        universalIdentifier,
        fallbackId: action.idByUniversalIdentifier?.[universalIdentifier],
      });
    }
  }

  if (Object.keys(fieldIdByUniversalIdentifier).length === 0) {
    return undefined;
  }

  return fieldIdByUniversalIdentifier;
};

const getJunctionTargetFieldUniversalIdentifier = (
  universalSettings: UniversalCreateFieldAction['flatEntities'][number]['universalSettings'],
): string | null | undefined => {
  if (
    !isDefined(universalSettings) ||
    !('junctionTargetFieldUniversalIdentifier' in universalSettings)
  ) {
    return undefined;
  }

  return universalSettings.junctionTargetFieldUniversalIdentifier;
};

const buildReferencedFieldIdByUniversalIdentifierForFieldAction = ({
  action,
  fieldIdByUniversalIdentifier,
}: {
  action: UniversalCreateFieldAction;
  fieldIdByUniversalIdentifier?: Record<string, string>;
}): Record<string, string> | undefined => {
  if (!isDefined(fieldIdByUniversalIdentifier)) {
    return undefined;
  }

  const referencedFieldIdByUniversalIdentifier: Record<string, string> = {};

  const addReference = (universalIdentifier: string | null | undefined) => {
    if (
      !isDefined(universalIdentifier) ||
      !isDefined(fieldIdByUniversalIdentifier[universalIdentifier])
    ) {
      return;
    }

    referencedFieldIdByUniversalIdentifier[universalIdentifier] =
      fieldIdByUniversalIdentifier[universalIdentifier];
  };

  for (const universalFlatFieldMetadata of action.flatEntities) {
    addReference(
      universalFlatFieldMetadata.relationTargetFieldMetadataUniversalIdentifier,
    );
    addReference(
      getJunctionTargetFieldUniversalIdentifier(
        universalFlatFieldMetadata.universalSettings,
      ),
    );
  }

  if (Object.keys(referencedFieldIdByUniversalIdentifier).length === 0) {
    return undefined;
  }

  return referencedFieldIdByUniversalIdentifier;
};

export const enrichCreateWorkspaceMigrationActionsWithIds = ({
  workspaceMigration,
  idByUniversalIdentifierByMetadataName,
}: {
  workspaceMigration: WorkspaceMigration;
  idByUniversalIdentifierByMetadataName: IdByUniversalIdentifierByMetadataName;
}): WorkspaceMigration => {
  const fieldMetadataIdByUniversalIdentifier =
    idByUniversalIdentifierByMetadataName.fieldMetadata;

  const fieldIdByUniversalIdentifier =
    buildFieldIdByUniversalIdentifierForFieldActions({
      actions: workspaceMigration.actions,
      providedFieldIdByUniversalIdentifier:
        fieldMetadataIdByUniversalIdentifier,
    });

  const buildIdByUniversalIdentifier = ({
    action,
    providedIdByUniversalIdentifier,
  }: {
    action: Pick<
      AllUniversalWorkspaceMigrationAction<'create'>,
      'flatEntities' | 'idByUniversalIdentifier'
    >;
    providedIdByUniversalIdentifier?: Record<string, string>;
  }): Record<string, string> =>
    Object.fromEntries(
      action.flatEntities.map(({ universalIdentifier }) => [
        universalIdentifier,
        providedIdByUniversalIdentifier?.[universalIdentifier] ??
          action.idByUniversalIdentifier?.[universalIdentifier] ??
          v4(),
      ]),
    );

  const enrichedActions = workspaceMigration.actions.map((action) => {
    if (action.type !== 'create') {
      return action;
    }

    switch (action.metadataName) {
      case 'objectMetadata': {
        return {
          ...action,
          idByUniversalIdentifier: buildIdByUniversalIdentifier({
            action,
            providedIdByUniversalIdentifier:
              idByUniversalIdentifierByMetadataName.objectMetadata,
          }),
          fieldIdByUniversalIdentifier:
            buildFieldIdByUniversalIdentifierForObjectAction({
              action,
              fieldMetadataIdByUniversalIdentifier:
                fieldMetadataIdByUniversalIdentifier ?? {},
            }),
        };
      }
      case 'fieldMetadata': {
        const referencedFieldIdByUniversalIdentifier =
          buildReferencedFieldIdByUniversalIdentifierForFieldAction({
            action,
            fieldIdByUniversalIdentifier,
          });

        return {
          ...action,
          idByUniversalIdentifier: buildIdByUniversalIdentifier({
            action,
            providedIdByUniversalIdentifier: fieldIdByUniversalIdentifier,
          }),
          ...(isDefined(referencedFieldIdByUniversalIdentifier) && {
            fieldIdByUniversalIdentifier:
              referencedFieldIdByUniversalIdentifier,
          }),
        };
      }
      default: {
        return {
          ...action,
          idByUniversalIdentifier: buildIdByUniversalIdentifier({
            action,
            providedIdByUniversalIdentifier:
              idByUniversalIdentifierByMetadataName[action.metadataName],
          }),
        };
      }
    }
  });

  return {
    ...workspaceMigration,
    actions: enrichedActions,
  };
};
