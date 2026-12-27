export const withExtraUniversalIdentifiers = <
  TFlatEntityMaps extends {
    universalIdentifierById: Partial<Record<string, string>>;
  },
>({
  flatEntityMaps,
  extraUniversalIdentifierById,
}: {
  flatEntityMaps: TFlatEntityMaps;
  extraUniversalIdentifierById: Record<string, string>;
}): TFlatEntityMaps => ({
  ...flatEntityMaps,
  universalIdentifierById: {
    ...flatEntityMaps.universalIdentifierById,
    ...extraUniversalIdentifierById,
  },
});
