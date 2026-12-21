import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';

export const getEmptyWorkspaceConversionArgumentsMock = () => ({
  conditionalAvailabilityFields: undefined,
  ownerFlatApplication: { id: 'owner-application-id' },
  existingAllFlatEntityMaps: createEmptyAllFlatEntityMaps(),
});
