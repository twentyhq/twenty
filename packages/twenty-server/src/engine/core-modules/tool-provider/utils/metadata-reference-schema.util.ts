import { z } from 'zod';

// 'id': only the id accepts null, to clear the reference on update
type Nullability = 'none' | 'both' | 'id';

type Key<TPrefix extends string, TSuffix extends string> = TPrefix extends ''
  ? Uncapitalize<TSuffix>
  : `${TPrefix}${TSuffix}`;

type ReferenceShape<
  TNameKey extends string,
  TIdKey extends string,
  TNullable extends Nullability,
> = {
  [K in TNameKey]: TNullable extends 'both'
    ? z.ZodOptional<z.ZodNullable<z.ZodString>>
    : z.ZodOptional<z.ZodString>;
} & {
  [K in TIdKey]: TNullable extends 'none'
    ? z.ZodOptional<z.ZodUUID>
    : z.ZodOptional<z.ZodNullable<z.ZodUUID>>;
};

type ReferenceOptions<TPrefix extends string, TNullable extends Nullability> = {
  prefix?: TPrefix;
  description: string;
  idDescriptionSuffix?: string;
  nullable?: TNullable;
};

const buildReferenceShape = (
  kind: 'Object' | 'Field',
  {
    prefix = '',
    description,
    idDescriptionSuffix,
    nullable = 'none',
  }: ReferenceOptions<string, Nullability>,
) => {
  const toKey = (suffix: string) =>
    prefix === ''
      ? `${suffix.charAt(0).toLowerCase()}${suffix.slice(1)}`
      : `${prefix}${suffix}`;
  const nameKey = toKey(`${kind}Name`);
  const nameSchema = z.string();
  const idSchema = z.uuid();

  return {
    [nameKey]: (nullable === 'both' ? nameSchema.nullable() : nameSchema)
      .optional()
      .describe(description),
    [toKey(`${kind}MetadataId`)]: (nullable === 'none'
      ? idSchema
      : idSchema.nullable()
    )
      .optional()
      .describe(
        [`Id of the ${kind.toLowerCase()}, instead of ${nameKey}`]
          .concat(idDescriptionSuffix ?? [])
          .join('. '),
      ),
  };
};

// An object taken by name, its id accepted instead: no prefix gives
// objectName / objectMetadataId, "target" gives targetObjectName / targetObjectMetadataId
export const objectReferenceSchema = <
  const TPrefix extends string = '',
  const TNullable extends Nullability = 'none',
>({
  example,
  description,
  ...options
}: ReferenceOptions<TPrefix, TNullable> & { example: string }) =>
  buildReferenceShape('Object', {
    ...options,
    description: `${description}, singular or plural (e.g. "${example}")`,
  }) as ReferenceShape<
    Key<TPrefix, 'ObjectName'>,
    Key<TPrefix, 'ObjectMetadataId'>,
    TNullable
  >;

// A field taken by name, its id accepted instead: no prefix gives
// fieldName / fieldMetadataId, "error" gives errorFieldName / errorFieldMetadataId
export const fieldReferenceSchema = <
  const TPrefix extends string = '',
  const TNullable extends Nullability = 'none',
>(
  options: ReferenceOptions<TPrefix, TNullable>,
) =>
  buildReferenceShape('Field', options) as ReferenceShape<
    Key<TPrefix, 'FieldName'>,
    Key<TPrefix, 'FieldMetadataId'>,
    TNullable
  >;
