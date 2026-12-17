import { type SettingsFormAiListItem } from 'twenty-shared/ai';
import { type z } from 'zod';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { type settingsDataModelFieldDescriptionFormSchema } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldDescriptionForm';
import { type settingsDataModelFieldIconLabelFormSchema } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIconLabelForm';
import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { type SettingsDataModelFieldMorphRelationFormValues } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationForm';
import { type FieldMetadataType } from '~/generated-metadata/graphql';

export type SettingsFieldForm = {
  values: z.infer<
    ReturnType<typeof settingsDataModelFieldIconLabelFormSchema>
  > &
    z.infer<ReturnType<typeof settingsDataModelFieldDescriptionFormSchema>> &
    SettingsDataModelFieldFormulaFormValues &
    Partial<
      Omit<
        SettingsDataModelFieldMorphRelationFormValues,
        'morphRelationObjectMetadataIds' | 'settings'
      >
    > & {
      options: SettingsFormAiListItem[];
      targetObject?: string;
      isUnique?: boolean | null;
    };
  fieldType: FieldMetadataType;
  activeOptions: FieldMetadataItemOption[];
  relationTargetObjectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'labelSingular'
  >[];
  isNewField: boolean;
  isLabelEditable: boolean;
  hasOptions: boolean;
  hasFormula: boolean;
  hasRelation: boolean;
  isTargetObjectEditable: boolean;
};
