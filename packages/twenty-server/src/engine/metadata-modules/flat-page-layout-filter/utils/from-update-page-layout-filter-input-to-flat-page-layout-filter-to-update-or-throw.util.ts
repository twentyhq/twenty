import { t } from '@lingui/core/macro';
import {
  extractAndSanitizeObjectStringFields,
  isDefined,
} from 'twenty-shared/utils';

import { FLAT_PAGE_LAYOUT_FILTER_EDITABLE_PROPERTIES } from 'src/engine/metadata-modules/flat-page-layout-filter/constants/flat-page-layout-filter-editable-properties.constant';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutFilterMaps } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter-maps.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { type UpdatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/update-page-layout-filter.input';
import {
  PageLayoutFilterException,
  PageLayoutFilterExceptionCode,
} from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { isCallerOverridingEntity } from 'src/engine/metadata-modules/overrides/utils/is-caller-overriding-entity.util';
import { sanitizeOverridableEntityInput } from 'src/engine/metadata-modules/overrides/utils/sanitize-overridable-entity-input.util';
import { mergeUpdateInExistingRecord } from 'src/utils/merge-update-in-existing-record.util';

export type UpdatePageLayoutFilterInputWithId = {
  id: string;
  update: UpdatePageLayoutFilterInput;
};

export const fromUpdatePageLayoutFilterInputToFlatPageLayoutFilterToUpdateOrThrow =
  ({
    updatePageLayoutFilterInput: rawUpdatePageLayoutFilterInput,
    flatPageLayoutFilterMaps,
    callerApplicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
  }: {
    updatePageLayoutFilterInput: UpdatePageLayoutFilterInputWithId;
    flatPageLayoutFilterMaps: FlatPageLayoutFilterMaps;
    callerApplicationUniversalIdentifier: string;
    workspaceCustomApplicationUniversalIdentifier: string;
  }): FlatPageLayoutFilter => {
    const { id: pageLayoutFilterToUpdateId } =
      extractAndSanitizeObjectStringFields(rawUpdatePageLayoutFilterInput, [
        'id',
      ]);

    const existingFlatPageLayoutFilterToUpdate =
      findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: pageLayoutFilterToUpdateId,
        flatEntityMaps: flatPageLayoutFilterMaps,
      });

    if (!isDefined(existingFlatPageLayoutFilterToUpdate)) {
      throw new PageLayoutFilterException(
        t`Page layout filter to update not found`,
        PageLayoutFilterExceptionCode.PAGE_LAYOUT_FILTER_NOT_FOUND,
      );
    }

    const editableProperties = extractAndSanitizeObjectStringFields(
      rawUpdatePageLayoutFilterInput.update,
      FLAT_PAGE_LAYOUT_FILTER_EDITABLE_PROPERTIES,
    );

    const shouldOverride = isCallerOverridingEntity({
      callerApplicationUniversalIdentifier,
      entityApplicationUniversalIdentifier:
        existingFlatPageLayoutFilterToUpdate.applicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
      isSystemSideEffect: false,
    });

    const { overrides, updatedEditableProperties } =
      sanitizeOverridableEntityInput({
        metadataName: 'pageLayoutFilter',
        existingFlatEntity: existingFlatPageLayoutFilterToUpdate,
        updatedEditableProperties: editableProperties,
        shouldOverride,
        callerApplicationUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier,
      });

    return {
      ...mergeUpdateInExistingRecord({
        existing: existingFlatPageLayoutFilterToUpdate,
        properties: [...FLAT_PAGE_LAYOUT_FILTER_EDITABLE_PROPERTIES],
        update: updatedEditableProperties,
      }),
      overrides,
    } as FlatPageLayoutFilter;
  };
