import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getNewViewDefaultViewSorts } from '@/views/utils/getNewViewDefaultViewSorts';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { ViewSortDirection } from '~/generated-metadata/graphql';

const fields = [
  { id: 'title-field-id', name: 'title' },
  { id: 'last-activity-field-id', name: 'lastActivityAt' },
] as FieldMetadataItem[];

describe('getNewViewDefaultViewSorts', () => {
  it('should sort a new inbox thread view by last activity, most recent first', () => {
    expect(
      getNewViewDefaultViewSorts({
        nameSingular: StandardObjectNameSingular.AgentChatThread,
        fields,
      }),
    ).toEqual([
      {
        id: expect.any(String),
        fieldMetadataId: 'last-activity-field-id',
        direction: ViewSortDirection.DESC,
      },
    ]);
  });

  it('should not sort a new view of an object that declares no default sort', () => {
    expect(
      getNewViewDefaultViewSorts({
        nameSingular: StandardObjectNameSingular.Company,
        fields,
      }),
    ).toEqual([]);
  });
});
