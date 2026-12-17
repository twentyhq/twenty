export type MetadataReferenceKey<
  TPrefix extends string,
  TSuffix extends string,
> = TPrefix extends '' ? Uncapitalize<TSuffix> : `${TPrefix}${TSuffix}`;
