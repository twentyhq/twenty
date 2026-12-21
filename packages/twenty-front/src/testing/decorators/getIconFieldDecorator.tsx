import { type Decorator } from '@storybook/react-vite';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { type FieldIconValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const RECORD_ID = '20202020-0000-4000-8000-000000000011';

export const getIconFieldDecorator =
  (fieldValue: FieldIconValue | null): Decorator =>
  (Story) => {
    jotaiStore.set(recordStoreFamilyState.atomFamily(RECORD_ID), {
      __typename: 'Company',
      id: RECORD_ID,
      icon: fieldValue,
    });

    return (
      <RecordFieldComponentInstanceContext.Provider
        value={{ instanceId: 'icon-field-component-instance-id' }}
      >
        <FieldContext.Provider
          value={{
            recordId: RECORD_ID,
            isLabelIdentifier: false,
            isRecordFieldReadOnly: false,
            fieldDefinition: {
              fieldMetadataId: 'icon-field-metadata-id',
              label: 'Icon',
              iconName: 'IconIcons',
              type: FieldMetadataType.ICON,
              metadata: {
                fieldName: 'icon',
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
