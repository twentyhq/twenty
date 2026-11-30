import { BadRequestException } from '@nestjs/common';

import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type RecordExportParameters } from 'src/engine/core-modules/record-export/types/record-export-parameters.type';
import { type ViewDraftInput } from 'src/engine/metadata-modules/view/dtos/inputs/view-draft.input';

export const getRecordExportViewDraftOrThrow = ({
  fieldMetadataIds,
  view,
}: Pick<
  RecordExportParameters,
  'fieldMetadataIds' | 'view'
>): ViewDraftInput => {
  if (isDefined(view) === isDefined(fieldMetadataIds)) {
    throw new BadRequestException(
      t`An export needs either a view or a list of fields.`,
    );
  }

  return (
    view ?? {
      viewFields: (fieldMetadataIds ?? []).map((fieldMetadataId) => ({
        fieldMetadataId,
      })),
    }
  );
};
