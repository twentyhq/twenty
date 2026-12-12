import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_LIST_VIEW_FIELD_DEFINITIONS } from 'src/database/commands/upgrade-version-command/2-66/constants/inbox-list-view-field-definitions.constant';
import { INBOX_LIST_VIEW_PROPERTIES } from 'src/database/commands/upgrade-version-command/2-66/constants/inbox-list-view-properties.constant';
import { LEGACY_INBOX_VIEW_TYPE } from 'src/database/commands/upgrade-version-command/2-66/constants/legacy-inbox-view-type.constant';
import { DEFAULT_VIEW_FIELD_SIZE } from 'src/engine/metadata-modules/flat-view-field/constants/default-view-field-size.constant';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { buildInitialViewFieldFlatEntity } from 'src/engine/metadata-modules/view/utils/build-initial-view-field-flat-entity.util';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';

type ExistingFlatViewField = Pick<
  FlatViewField,
  'viewUniversalIdentifier' | 'fieldMetadataUniversalIdentifier' | 'position'
>;

const STANDARD_VIEW_FIELDS_BY_VIEW_UNIVERSAL_IDENTIFIER = new Map<
  string,
  Partial<Record<string, { universalIdentifier: string }>>
>(
  Object.values(STANDARD_OBJECTS.agentChatThread.views).map(
    ({ universalIdentifier, viewFields }) => [universalIdentifier, viewFields],
  ),
);

const buildViewFieldsToCreate = ({
  viewUniversalIdentifier,
  applicationUniversalIdentifier,
  existingFlatViewFields,
  now,
}: {
  viewUniversalIdentifier: string;
  applicationUniversalIdentifier: string;
  existingFlatViewFields: ExistingFlatViewField[];
  now: string;
}): UniversalFlatViewField[] => {
  const existingPositions = existingFlatViewFields.map(
    ({ position }) => position,
  );
  const hasExistingFlatViewFields = existingPositions.length > 0;
  const firstAppendedPosition = hasExistingFlatViewFields
    ? Math.max(...existingPositions) + 1
    : 0;
  const labelIdentifierPosition = hasExistingFlatViewFields
    ? Math.min(...existingPositions) - 1
    : 0;

  return INBOX_LIST_VIEW_FIELD_DEFINITIONS.flatMap(
    ({ fieldName, isVisible }, index) => {
      const fieldMetadataUniversalIdentifier =
        STANDARD_OBJECTS.agentChatThread.fields[fieldName].universalIdentifier;

      const isFieldAlreadyInView = existingFlatViewFields.some(
        (existingFlatViewField) =>
          existingFlatViewField.fieldMetadataUniversalIdentifier ===
          fieldMetadataUniversalIdentifier,
      );

      if (isFieldAlreadyInView) {
        return [];
      }

      const viewField = buildInitialViewFieldFlatEntity({
        applicationUniversalIdentifier,
        initialViewUniversalIdentifier: viewUniversalIdentifier,
        fieldMetadataUniversalIdentifier,
        isVisible,
        size: DEFAULT_VIEW_FIELD_SIZE,
        position:
          fieldName === 'title'
            ? labelIdentifierPosition
            : firstAppendedPosition + index,
        aggregateOperation: null,
        isActive: true,
        createdAt: now,
      });

      const standardViewFieldUniversalIdentifier =
        STANDARD_VIEW_FIELDS_BY_VIEW_UNIVERSAL_IDENTIFIER.get(
          viewUniversalIdentifier,
        )?.[fieldName]?.universalIdentifier;

      return [
        isDefined(standardViewFieldUniversalIdentifier)
          ? {
              ...viewField,
              universalIdentifier: standardViewFieldUniversalIdentifier,
            }
          : viewField,
      ];
    },
  );
};

export const buildInboxViewToListViewOperations = <
  TFlatView extends Pick<
    FlatView,
    'universalIdentifier' | 'applicationUniversalIdentifier'
  > & { type: string },
>({
  flatViews,
  flatViewFields,
  workspaceCustomApplicationUniversalIdentifier,
  now,
}: {
  flatViews: TFlatView[];
  flatViewFields: ExistingFlatViewField[];
  workspaceCustomApplicationUniversalIdentifier: string;
  now: string;
}) =>
  [
    TWENTY_STANDARD_APPLICATION.universalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
  ]
    .map((writerApplicationUniversalIdentifier) => {
      const inboxFlatViews = flatViews.filter(
        ({ type, applicationUniversalIdentifier }) =>
          type === LEGACY_INBOX_VIEW_TYPE &&
          applicationUniversalIdentifier ===
            writerApplicationUniversalIdentifier,
      );

      return {
        writerApplicationUniversalIdentifier,
        viewsToUpdate: inboxFlatViews.map((inboxFlatView) => ({
          ...inboxFlatView,
          ...INBOX_LIST_VIEW_PROPERTIES,
          updatedAt: now,
        })),
        viewFieldsToCreate: inboxFlatViews.flatMap(({ universalIdentifier }) =>
          buildViewFieldsToCreate({
            viewUniversalIdentifier: universalIdentifier,
            applicationUniversalIdentifier:
              writerApplicationUniversalIdentifier,
            existingFlatViewFields: flatViewFields.filter(
              ({ viewUniversalIdentifier }) =>
                viewUniversalIdentifier === universalIdentifier,
            ),
            now,
          }),
        ),
      };
    })
    .filter(({ viewsToUpdate }) => viewsToUpdate.length > 0);
