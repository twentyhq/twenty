import { type UpdateViewInput } from 'src/engine/metadata-modules/view/dtos/inputs/update-view.input';

export type CompleteViewSettings = Pick<
  UpdateViewInput,
  | 'name'
  | 'icon'
  | 'type'
  | 'isPrivate'
  | 'mainGroupByFieldMetadataId'
  | 'shouldHideEmptyGroups'
  | 'kanbanAggregateOperation'
  | 'kanbanAggregateOperationFieldMetadataId'
  | 'calendarLayout'
  | 'calendarFieldMetadataId'
  | 'calendarEndFieldMetadataId'
>;
