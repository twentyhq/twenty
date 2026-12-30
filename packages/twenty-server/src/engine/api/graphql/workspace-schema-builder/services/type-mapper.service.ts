import { Injectable } from '@nestjs/common';
import { GraphQLISODateTime } from '@nestjs/graphql';

import {
  GraphQLBoolean,
  type GraphQLEnumType,
  GraphQLID,
  type GraphQLInputObjectType,
  type GraphQLInputType,
  GraphQLList,
  type GraphQLObjectType,
  type GraphQLOutputType,
  type GraphQLScalarType,
  GraphQLString,
} from 'graphql';
import GraphQLJSON from 'graphql-type-json';
import {
  AggregateOperations,
  type FieldMetadataDefaultValue,
  type FieldMetadataSettings,
  FieldMetadataType,
  NumberDataType,
} from 'twenty-shared/types';

import { OrderByDirectionType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/enum';
import {
  ArrayFilterType,
  BigFloatFilterType,
  BooleanFilterType,
  DateFilterType,
  DateTimeFilterType,
  FloatFilterType,
  RawJsonFilterType,
  StringFilterType,
} from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/input';
import { FilesInputType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/input/files.input-type';
import { IconInputType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/input/icon.input-type';
import { MultiSelectFilterType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/input/multi-select-filter.input-type';
import { RichTextFilterType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/input/rich-text.input-type';
import { SelectFilterType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/input/select-filter.input-type';
import { TSVectorFilterType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/input/ts-vector-filter.input-type';
import { UUIDFilterType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/input/uuid-filter.input-type';
import { FilesObjectType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/object/files.object-type';
import { IconObjectType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/object/icon.object-type';
import {
  BigFloatScalarType,
  DateScalarType,
  TSVectorScalarType,
  UUIDScalarType,
} from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { PositionScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars/position.scalar';
import { getNumberFilterType } from 'src/engine/api/graphql/workspace-schema-builder/utils/get-number-filter-type.util';
import { getNumberScalarType } from 'src/engine/api/graphql/workspace-schema-builder/utils/get-number-scalar-type.util';

export interface TypeOptions {
  settings?: FieldMetadataSettings<FieldMetadataType>;
  isIdField?: boolean;
  nullable?: boolean;
  defaultValue?: FieldMetadataDefaultValue<FieldMetadataType>;
  isArray?: boolean;
  arrayDepth?: number;
}

const StringArrayScalarType = new GraphQLList(GraphQLString);

@Injectable()
export class TypeMapperService {
  private readonly baseTypeScalarMapping = new Map<
    FieldMetadataType,
    GraphQLScalarType | GraphQLList<GraphQLScalarType>
  >([
    [FieldMetadataType.UUID, UUIDScalarType],
    [FieldMetadataType.TEXT, GraphQLString],
    [FieldMetadataType.DATE_TIME, GraphQLISODateTime],
    [FieldMetadataType.DATE, DateScalarType],
    [FieldMetadataType.BOOLEAN, GraphQLBoolean],
    [FieldMetadataType.NUMERIC, BigFloatScalarType],
    [FieldMetadataType.POSITION, PositionScalarType],
    [FieldMetadataType.RAW_JSON, GraphQLJSON],
    [FieldMetadataType.ARRAY, StringArrayScalarType],
    [FieldMetadataType.TS_VECTOR, TSVectorScalarType],
  ]);

  mapToPreBuiltGraphQLOutputType({
    fieldMetadataType,
    typeOptions,
  }: {
    fieldMetadataType: FieldMetadataType;
    typeOptions?: TypeOptions;
  }):
    | GraphQLScalarType
    | GraphQLList<GraphQLOutputType>
    | GraphQLObjectType
    | undefined {
    if (this.isIdOrRelationType(fieldMetadataType, typeOptions)) {
      return GraphQLID;
    }

    if (fieldMetadataType === FieldMetadataType.NUMBER) {
      return this.getNumberScalarTypeFromOptions(typeOptions);
    }

    if (fieldMetadataType === FieldMetadataType.FILES) {
      return FilesObjectType;
    }

    if (fieldMetadataType === FieldMetadataType.ICON) {
      return IconObjectType;
    }

    return this.baseTypeScalarMapping.get(fieldMetadataType);
  }

  mapToPreBuiltGraphQLInputType({
    fieldMetadataType,
    typeOptions,
  }: {
    fieldMetadataType: FieldMetadataType;
    typeOptions?: TypeOptions;
  }):
    | GraphQLScalarType
    | GraphQLList<GraphQLInputType>
    | GraphQLInputObjectType
    | undefined {
    if (this.isIdOrRelationType(fieldMetadataType, typeOptions)) {
      return GraphQLID;
    }

    if (fieldMetadataType === FieldMetadataType.NUMBER) {
      return this.getNumberScalarTypeFromOptions(typeOptions);
    }

    if (fieldMetadataType === FieldMetadataType.FILES) {
      return FilesInputType;
    }

    if (fieldMetadataType === FieldMetadataType.ICON) {
      return IconInputType;
    }

    return this.baseTypeScalarMapping.get(fieldMetadataType);
  }

  private isIdOrRelationType(
    fieldMetadataType: FieldMetadataType,
    typeOptions?: TypeOptions,
  ): boolean {
    return (
      typeOptions?.isIdField === true ||
      fieldMetadataType === FieldMetadataType.RELATION ||
      fieldMetadataType === FieldMetadataType.MORPH_RELATION
    );
  }

  private getNumberScalarTypeFromOptions(
    typeOptions?: TypeOptions,
  ): GraphQLScalarType {
    return getNumberScalarType(
      (typeOptions?.settings as FieldMetadataSettings<FieldMetadataType.NUMBER>)
        ?.dataType ?? NumberDataType.FLOAT,
    );
  }

  mapToFilterType(
    fieldMetadataType: FieldMetadataType,
    typeOptions?: TypeOptions,
  ): GraphQLInputObjectType | GraphQLScalarType | undefined {
    if (
      typeOptions?.isIdField ||
      fieldMetadataType === FieldMetadataType.RELATION ||
      fieldMetadataType === FieldMetadataType.MORPH_RELATION
    ) {
      return UUIDFilterType;
    }

    const typeFilterMapping = new Map<
      FieldMetadataType,
      GraphQLInputObjectType | GraphQLScalarType
    >([
      [FieldMetadataType.UUID, UUIDFilterType],
      [FieldMetadataType.TEXT, StringFilterType],
      [FieldMetadataType.DATE_TIME, DateTimeFilterType],
      [FieldMetadataType.DATE, DateFilterType],
      [FieldMetadataType.BOOLEAN, BooleanFilterType],
      [
        FieldMetadataType.NUMBER,
        getNumberFilterType(
          (
            typeOptions?.settings as FieldMetadataSettings<FieldMetadataType.NUMBER>
          )?.dataType,
        ),
      ],
      [FieldMetadataType.NUMERIC, BigFloatFilterType],
      [FieldMetadataType.POSITION, FloatFilterType],
      [FieldMetadataType.FILES, RawJsonFilterType],
      [FieldMetadataType.ICON, RawJsonFilterType],
      [FieldMetadataType.RAW_JSON, RawJsonFilterType],
      [FieldMetadataType.RICH_TEXT, RichTextFilterType],
      [FieldMetadataType.ARRAY, ArrayFilterType],
      [FieldMetadataType.MULTI_SELECT, MultiSelectFilterType],
      [FieldMetadataType.SELECT, SelectFilterType],
      [FieldMetadataType.TS_VECTOR, TSVectorFilterType],
    ]);

    return typeFilterMapping.get(fieldMetadataType);
  }

  mapToOrderByType(
    fieldMetadataType: FieldMetadataType,
  ): GraphQLInputType | undefined {
    const typeOrderByMapping = new Map<FieldMetadataType, GraphQLEnumType>([
      [FieldMetadataType.UUID, OrderByDirectionType],
      [FieldMetadataType.RELATION, OrderByDirectionType],
      [FieldMetadataType.MORPH_RELATION, OrderByDirectionType],
      [FieldMetadataType.TEXT, OrderByDirectionType],
      [FieldMetadataType.DATE_TIME, OrderByDirectionType],
      [FieldMetadataType.DATE, OrderByDirectionType],
      [FieldMetadataType.BOOLEAN, OrderByDirectionType],
      [FieldMetadataType.NUMBER, OrderByDirectionType],
      [FieldMetadataType.NUMERIC, OrderByDirectionType],
      [FieldMetadataType.RATING, OrderByDirectionType],
      [FieldMetadataType.SELECT, OrderByDirectionType],
      [FieldMetadataType.MULTI_SELECT, OrderByDirectionType],
      [FieldMetadataType.POSITION, OrderByDirectionType],
      [FieldMetadataType.FILES, OrderByDirectionType],
      [FieldMetadataType.ICON, OrderByDirectionType],
      [FieldMetadataType.RAW_JSON, OrderByDirectionType],
      [FieldMetadataType.ARRAY, OrderByDirectionType],
      [FieldMetadataType.TS_VECTOR, OrderByDirectionType], // TODO: Add TSVectorOrderByType
    ]);

    return typeOrderByMapping.get(fieldMetadataType);
  }

  mapToOrderByWithGroupByType(
    aggregationType: AggregateOperations,
  ): GraphQLInputType | undefined {
    const typeOrderByMapping = new Map<AggregateOperations, GraphQLInputType>([
      [AggregateOperations.SUM, OrderByDirectionType],
      [AggregateOperations.COUNT, OrderByDirectionType],
      [AggregateOperations.COUNT_UNIQUE_VALUES, OrderByDirectionType],
      [AggregateOperations.COUNT_EMPTY, OrderByDirectionType],
      [AggregateOperations.COUNT_NOT_EMPTY, OrderByDirectionType],
      [AggregateOperations.COUNT_TRUE, OrderByDirectionType],
      [AggregateOperations.COUNT_FALSE, OrderByDirectionType],
      [AggregateOperations.PERCENTAGE_EMPTY, OrderByDirectionType],
      [AggregateOperations.PERCENTAGE_NOT_EMPTY, OrderByDirectionType],
      [AggregateOperations.MIN, OrderByDirectionType],
      [AggregateOperations.MAX, OrderByDirectionType],
      [AggregateOperations.AVG, OrderByDirectionType],
    ]);

    return typeOrderByMapping.get(aggregationType);
  }
}
