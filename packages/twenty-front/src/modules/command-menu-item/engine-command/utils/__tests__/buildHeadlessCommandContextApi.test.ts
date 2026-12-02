import { createStore } from 'jotai';

import { buildHeadlessCommandContextApi } from '@/command-menu-item/engine-command/utils/buildHeadlessCommandContextApi';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { EngineComponentKey } from '~/generated-metadata/graphql';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

it('uses the originating index for record commands, including a widget with its own view scope', () => {
  const store = createStore();
  const person = getMockObjectMetadataItemOrThrow('person');
  store.set(metadataStoreState.atomFamily('objectMetadataItems'), {
    current: [person],
    draft: [],
    status: 'up-to-date',
  });
  const scope = { instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID };
  store.set(
    contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily(scope),
    person.id,
  );
  store.set(contextStoreCurrentViewIdComponentState.atomFamily(scope), 'team');
  const command = {
    store,
    contextStoreInstanceId: scope.instanceId,
    engineComponentKey: EngineComponentKey.EXPORT_RECORDS,
  };

  expect(buildHeadlessCommandContextApi(command).recordIndexId).toBe(
    'split-view-second-pane-people-team',
  );
  store.set(
    contextStoreCurrentViewIdComponentState.atomFamily(scope),
    undefined,
  );
  expect(
    buildHeadlessCommandContextApi({
      ...command,
      viewInstanceId: 'people-team-related-record',
    }).recordIndexId,
  ).toBe('people-team-related-record');
});
