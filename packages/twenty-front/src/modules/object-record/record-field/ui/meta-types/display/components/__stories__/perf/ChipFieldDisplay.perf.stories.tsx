import { type Meta, type StoryObj } from '@storybook/react-vite';

import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { ChipFieldDisplay } from '@/object-record/record-field/ui/meta-types/display/components/ChipFieldDisplay';
import { RecordIndexContextProvider } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useRecordIndexFieldMetadataDerivedStates } from '@/object-record/record-index/hooks/useRecordIndexFieldMetadataDerivedStates';
import { RecordTableComponentInstanceContext } from '@/object-record/record-table/states/context/RecordTableComponentInstanceContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ContextStoreDecorator } from '~/testing/decorators/ContextStoreDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { getFieldDecorator } from '~/testing/decorators/getFieldDecorator';
import { getProfilingStory } from '~/testing/profiling/utils/getProfilingStory';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const meta: Meta = {
  title: 'UI/Data/Field/Display/ChipFieldDisplay',
  decorators: [
    ContextStoreDecorator,
    (Story) => {
      const instanceId = 'child-field-display-scope';

      const companyObjectMetadataItem =
        getTestEnrichedObjectMetadataItemsMock().find(
          (item) => item.nameSingular === StandardObjectNameSingular.Company,
        )!;

      const {
        fieldDefinitionByFieldMetadataItemId,
        fieldMetadataItemByFieldMetadataItemId,
        labelIdentifierFieldMetadataItem,
        recordFieldByFieldMetadataItemId,
      } = useRecordIndexFieldMetadataDerivedStates(
        companyObjectMetadataItem,
        instanceId,
      );

      return (
        <RecordTableComponentInstanceContext.Provider
          value={{
            instanceId,
          }}
        >
          <RecordIndexContextProvider
            value={{
              objectPermissionsByObjectMetadataId: {},
              indexIdentifierUrl: () => '',
              onIndexRecordsLoaded: () => {},
              objectNamePlural: StandardObjectNamePlural.Company,
              objectNameSingular: StandardObjectNameSingular.Company,
              objectMetadataItem: companyObjectMetadataItem,
              recordIndexId: instanceId,
              viewBarInstanceId: instanceId,
              fieldDefinitionByFieldMetadataItemId,
              fieldMetadataItemByFieldMetadataItemId,
              labelIdentifierFieldMetadataItem,
              recordFieldByFieldMetadataItemId,
            }}
          >
            <Story />
          </RecordIndexContextProvider>
        </RecordTableComponentInstanceContext.Provider>
      );
    },
    MemoryRouterDecorator,
    getFieldDecorator('person', 'name'),
    ComponentDecorator,
  ],
  beforeEach: () => {
    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      getTestEnrichedObjectMetadataItemsMock(),
    );
  },
  component: ChipFieldDisplay,
  args: {},
  parameters: {
    chromatic: { disableSnapshot: true },
  },
};

export default meta;

type Story = StoryObj<typeof ChipFieldDisplay>;

export const Default: Story = {};

export const Performance = getProfilingStory({
  componentName: 'ChipFieldDisplay',
  averageThresholdInMs: 1,
  numberOfRuns: 20,
  numberOfTestsPerRun: 100,
});
