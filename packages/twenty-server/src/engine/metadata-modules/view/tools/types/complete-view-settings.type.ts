import { type UpdateViewInput } from 'src/engine/metadata-modules/view/dtos/inputs/update-view.input';
import { type ViewSettingsFieldMetadataIds } from 'src/engine/metadata-modules/view/tools/types/view-settings-field-metadata-ids.type';

export type CompleteViewSettings = Pick<
  UpdateViewInput,
  | 'name'
  | 'icon'
  | 'type'
  | 'isPrivate'
  | 'kanbanAggregateOperation'
  | 'calendarLayout'
> &
  ViewSettingsFieldMetadataIds;
