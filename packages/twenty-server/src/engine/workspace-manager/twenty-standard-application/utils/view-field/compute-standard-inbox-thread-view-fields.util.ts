import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { capitalize, typedObjectEntries } from 'twenty-shared/utils';

import { DEFAULT_VIEW_FIELD_SIZE } from 'src/engine/metadata-modules/flat-view-field/constants/default-view-field-size.constant';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { INBOX_THREAD_VIEW_FIELD_DEFINITIONS } from 'src/engine/workspace-manager/twenty-standard-application/constants/inbox-thread-view-field-definitions.constant';
import {
  createStandardViewFieldFlatMetadata,
  type CreateStandardViewFieldArgs,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/view-field/create-standard-view-field-flat-metadata.util';

const INBOX_THREAD_VIEW_ENTRIES = typedObjectEntries(
  STANDARD_OBJECTS.inboxThread.views,
);

export const computeStandardInboxThreadViewFields = (
  args: Omit<CreateStandardViewFieldArgs<'inboxThread'>, 'context'>,
): Record<string, FlatViewField> =>
  Object.fromEntries(
    INBOX_THREAD_VIEW_ENTRIES.flatMap(([viewName]) =>
      INBOX_THREAD_VIEW_FIELD_DEFINITIONS.map(
        ({ fieldName, isVisible }, position) => [
          `${viewName}${capitalize(fieldName)}`,
          createStandardViewFieldFlatMetadata({
            ...args,
            objectName: 'inboxThread',
            context: {
              viewName,
              viewFieldName: fieldName,
              fieldName,
              position,
              isVisible,
              size: DEFAULT_VIEW_FIELD_SIZE,
            },
          }),
        ],
      ),
    ),
  );
