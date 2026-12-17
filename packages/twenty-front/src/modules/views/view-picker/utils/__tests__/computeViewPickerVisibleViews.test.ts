import {
  StandardObjectNameSingular,
  ViewFilterOperand,
} from 'twenty-shared/types';

import { ViewKey } from '@/views/types/ViewKey';
import { computeViewPickerVisibleViews } from '@/views/view-picker/utils/computeViewPickerVisibleViews';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

const INDEX_VIEW = { id: 'index-view-id', key: ViewKey.INDEX, viewFilters: [] };
const INITIAL_VIEW = { id: 'initial-view-id', key: null, viewFilters: [] };
const USER_VIEW = { id: 'user-view-id', key: null, viewFilters: [] };
const company = {
  objectMetadataItem: {
    nameSingular: StandardObjectNameSingular.Company,
    fields: [],
  },
  accessibleChannels: [],
};

describe('computeViewPickerVisibleViews', () => {
  it('hides the index view', () => {
    const result = computeViewPickerVisibleViews({
      ...company,
      views: [INDEX_VIEW, INITIAL_VIEW, USER_VIEW],
    });

    expect(result).toEqual([INITIAL_VIEW, USER_VIEW]);
  });

  it('keeps the index view visible while it is the one being displayed', () => {
    const result = computeViewPickerVisibleViews({
      ...company,
      views: [INDEX_VIEW, INITIAL_VIEW],
      currentViewId: INDEX_VIEW.id,
    });

    expect(result).toEqual([INDEX_VIEW, INITIAL_VIEW]);
  });

  it('keeps the index view when hiding it would leave no view at all', () => {
    const result = computeViewPickerVisibleViews({
      ...company,
      views: [INDEX_VIEW],
    });

    expect(result).toEqual([INDEX_VIEW]);
  });

  describe('inbox threads', () => {
    const support = { id: '60ad8440-7588-4e8d-9b26-9ffb77d1ad15' };
    const sales = { id: '022cd0ad-8019-4c48-b27e-6177ad48871b' };
    const field = { id: 'channel-field', name: 'channelId' };
    const filter = {
      id: 'filter',
      fieldMetadataId: field.id,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify([support.id]),
    };
    const custom = { id: 'custom', isPrivate: true, viewFilters: [filter] };
    const mentions = {
      id: 'mentions',
      presetFilter: ViewPresetFilter.INBOX_MENTIONS,
      viewFilters: [filter],
    };
    const otherChannel = {
      id: 'sales',
      viewFilters: [{ ...filter, value: JSON.stringify([sales.id]) }],
    };
    const options = {
      objectMetadataItem: {
        nameSingular: StandardObjectNameSingular.InboxThread,
        fields: [field],
      },
      accessibleChannels: [support, sales],
      views: [INDEX_VIEW, INITIAL_VIEW, custom, mentions, otherChannel],
      currentViewId: mentions.id,
    };

    it('shows only views from the same channel, including private views and Mentions', () => {
      expect(computeViewPickerVisibleViews(options)).toEqual([
        custom,
        mentions,
      ]);
    });

    it('keeps grouped, negative and multi-channel filters in Inbox', () => {
      const inboxViews = [
        { ...filter, viewFilterGroupId: 'group' },
        { ...filter, operand: ViewFilterOperand.IS_NOT },
        { ...filter, value: JSON.stringify([support.id, sales.id]) },
      ].map((viewFilter, index) => ({
        id: String(index),
        viewFilters: [viewFilter],
      }));

      expect(
        computeViewPickerVisibleViews({
          ...options,
          currentViewId: INITIAL_VIEW.id,
          views: [...options.views, ...inboxViews],
        }),
      ).toEqual([INITIAL_VIEW, ...inboxViews]);
    });

    it('hides views until the current view and channel field are available', () => {
      expect(
        computeViewPickerVisibleViews({ ...options, currentViewId: undefined }),
      ).toEqual([]);
      expect(
        computeViewPickerVisibleViews({
          ...options,
          objectMetadataItem: { ...options.objectMetadataItem, fields: [] },
        }),
      ).toEqual([]);
    });

    it('hides the list while channel access is unknown or has been lost', () => {
      expect(
        computeViewPickerVisibleViews({ ...options, accessibleChannels: [] }),
      ).toEqual([]);
      expect(
        computeViewPickerVisibleViews({
          ...options,
          accessibleChannels: [sales],
        }),
      ).toEqual([]);
    });
  });
});
