import { t } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { type SettingsFormAiForm } from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { capitalize, isDefined } from 'twenty-shared/utils';
import { MAIN_COLOR_NAMES } from 'twenty-ui/theme';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { OBJECT_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/ObjectNameMaximumLength';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

export type ObjectSettingsFormAiValues = Pick<
  SettingsDataModelObjectAboutFormValues,
  | 'labelSingular'
  | 'labelPlural'
  | 'icon'
  | 'color'
  | 'description'
  | 'skipNameField'
>;

const toObjectLabel = (value: string) =>
  capitalize(value.slice(0, OBJECT_NAME_MAXIMUM_LENGTH));

const toObjectFormValuesUpdate = (
  update: SettingsFormAiForm['values'],
): Partial<ObjectSettingsFormAiValues> => {
  const color = MAIN_COLOR_NAMES.find(
    (colorName) => colorName === update.color,
  );

  return {
    ...(isString(update.labelSingular) && {
      labelSingular: toObjectLabel(update.labelSingular),
    }),
    ...(isString(update.labelPlural) && {
      labelPlural: toObjectLabel(update.labelPlural),
    }),
    ...(isString(update.icon) && { icon: update.icon }),
    ...(isDefined(color) && { color }),
    ...('description' in update && {
      description: isString(update.description) ? update.description : null,
    }),
    ...(isString(update.skipNameField) && {
      skipNameField: update.skipNameField === 'true',
    }),
  };
};

export const buildObjectSettingsFormAiIntegration = ({
  objectMetadataItems,
  existingObject,
  values,
  validationErrors,
  onUpdate,
}: {
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    | 'id'
    | 'nameSingular'
    | 'namePlural'
    | 'labelSingular'
    | 'labelPlural'
    | 'color'
  >[];
  existingObject?: {
    id: string;
    isCustom: boolean;
    isLabelSyncedWithName: boolean;
  };
  values: Partial<ObjectSettingsFormAiValues>;
  validationErrors: SettingsFormAiForm['validationErrors'];
  onUpdate: (update: Partial<ObjectSettingsFormAiValues>) => void;
}): SettingsFormAiIntegration => {
  const isNewObject = !isDefined(existingObject);
  const isColorEditable = isNewObject || existingObject.isCustom;
  const labelDescription = doNotTranslate(
    `At most ${OBJECT_NAME_MAXIMUM_LENGTH} characters.`,
  );

  return {
    formType: SettingsFormAiFormType.OBJECT,
    examplePrompt: isNewObject
      ? t`What should this object track?`
      : t`What should change on this object?`,
    isAutoSaved: !isNewObject,
    editableFields: [
      {
        name: 'labelSingular',
        label: t`Singular`,
        description: labelDescription,
        type: 'TEXT',
        isNullable: false,
      },
      {
        name: 'labelPlural',
        label: t`Plural`,
        description: labelDescription,
        type: 'TEXT',
        isNullable: false,
      },
      { name: 'icon', label: t`Icon`, type: 'ICON', isNullable: false },
      ...(isColorEditable
        ? [
            {
              name: 'color',
              label: t`Color`,
              description: doNotTranslate('Color of the icon.'),
              type: 'SELECT' as const,
              isNullable: false,
              options: MAIN_COLOR_NAMES.map((color) => ({
                value: color,
                label: color,
              })),
            },
          ]
        : []),
      {
        name: 'description',
        label: t`Description`,
        type: 'TEXT',
        isNullable: true,
      },
      ...(isNewObject
        ? [
            {
              name: 'skipNameField',
              label: t`Skip creating a Name field`,
              description: doNotTranslate(
                'True only for an object whose records just link two others.',
              ),
              type: 'SELECT' as const,
              isNullable: false,
              options: [
                { value: 'true', label: t`True` },
                { value: 'false', label: t`False` },
              ],
            },
          ]
        : []),
    ],
    values: {
      labelSingular: values.labelSingular ?? null,
      labelPlural: values.labelPlural ?? null,
      icon: values.icon ?? null,
      ...(isColorEditable && { color: values.color ?? null }),
      description: values.description ?? null,
      ...(isNewObject && {
        skipNameField: String(values.skipNameField ?? false),
      }),
    },
    validationErrors,
    context: {
      ...(!isNewObject && {
        doLabelsRenameApi:
          existingObject.isCustom && existingObject.isLabelSyncedWithName,
      }),
      existingObjects: objectMetadataItems
        .filter(({ id }) => id !== existingObject?.id)
        .map(
          ({
            nameSingular,
            namePlural,
            labelSingular,
            labelPlural,
            color,
          }) => ({
            nameSingular,
            namePlural,
            labelSingular,
            labelPlural,
            color,
          }),
        ),
    },
    onUpdate: (update) => onUpdate(toObjectFormValuesUpdate(update)),
  };
};
