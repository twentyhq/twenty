import { isNull } from '@sniptt/guards';
import { type Decorator } from '@storybook/react-vite';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const RECORD_ID = '20202020-0000-4000-8000-000000000011';

type GetAvatarFieldDecoratorArgs = {
  fieldValue: Partial<FieldAvatarValue> | null;
  fieldType?: FieldMetadataType.AVATAR | FieldMetadataType.ICON;
};

export const getAvatarFieldDecorator =
  ({
    fieldValue,
    fieldType = FieldMetadataType.AVATAR,
  }: GetAvatarFieldDecoratorArgs): Decorator =>
  (Story) => {
    jotaiStore.set(recordStoreFamilyState.atomFamily(RECORD_ID), {
      __typename: 'Company',
      id: RECORD_ID,
      avatar: isNull(fieldValue)
        ? null
        : {
            iconName: null,
            iconColor: null,
            emoji: null,
            backgroundColor: null,
            files: null,
            ...fieldValue,
          },
    });

    return (
      <RecordFieldComponentInstanceContext.Provider
        value={{ instanceId: 'avatar-field-component-instance-id' }}
      >
        <FieldContext.Provider
          value={{
            recordId: RECORD_ID,
            isLabelIdentifier: false,
            isRecordFieldReadOnly: false,
            fieldDefinition: {
              fieldMetadataId: 'avatar-field-metadata-id',
              label: 'Avatar',
              iconName: 'IconUserCircle',
              type: fieldType,
              metadata: {
                fieldName: 'avatar',
                objectMetadataNameSingular: 'company',
              },
            },
          }}
        >
          <Story />
        </FieldContext.Provider>
      </RecordFieldComponentInstanceContext.Provider>
    );
  };
