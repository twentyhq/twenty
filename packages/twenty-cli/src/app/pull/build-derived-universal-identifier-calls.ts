import {
  type getFieldUniversalIdentifier,
  type getIndexFieldUniversalIdentifier,
  type getInitialViewUniversalIdentifier,
  type getSystemRecordPageLayoutUniversalIdentifier,
  type getSystemViewFieldUniversalIdentifier,
  type getSystemViewUniversalIdentifier,
  type FieldManifest,
  type IndexManifest,
  type getInitialViewFieldUniversalIdentifier,
  type ViewFieldManifest,
  type ViewManifest,
  type ObjectManifest,
  type PageLayoutManifest,
  type StandaloneViewFieldManifest,
  SYSTEM_FIELD_NAMES,
  SYSTEM_VIEW_KEYS,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

export type DerivedUniversalIdentifierHelpers = Partial<{
  getFieldUniversalIdentifier: typeof getFieldUniversalIdentifier;
  getIndexFieldUniversalIdentifier: typeof getIndexFieldUniversalIdentifier;
  getInitialViewUniversalIdentifier: typeof getInitialViewUniversalIdentifier;
  getSystemRecordPageLayoutUniversalIdentifier: typeof getSystemRecordPageLayoutUniversalIdentifier;
  getSystemViewFieldUniversalIdentifier: typeof getSystemViewFieldUniversalIdentifier;
  getSystemViewUniversalIdentifier: typeof getSystemViewUniversalIdentifier;
  getInitialViewFieldUniversalIdentifier: typeof getInitialViewFieldUniversalIdentifier;
}>;

export type DerivedUniversalIdentifierCall = {
  helperName: keyof DerivedUniversalIdentifierHelpers;
  argument: Record<string, string>;
};

type DerivableManifest = {
  objects?: Pick<ObjectManifest, 'universalIdentifier'>[];
  fields?: Pick<FieldManifest, 'objectUniversalIdentifier'>[];
  views?: (Pick<
    ViewManifest,
    'universalIdentifier' | 'objectUniversalIdentifier'
  > & {
    fields?: Pick<
      ViewFieldManifest,
      'universalIdentifier' | 'fieldMetadataUniversalIdentifier'
    >[];
  })[];
  viewFields?: Pick<
    StandaloneViewFieldManifest,
    | 'universalIdentifier'
    | 'viewUniversalIdentifier'
    | 'fieldMetadataUniversalIdentifier'
  >[];
  pageLayouts?: Pick<PageLayoutManifest, 'objectUniversalIdentifier'>[];
  indexes?: Pick<IndexManifest, 'universalIdentifier' | 'fields'>[];
};

const collectObjectUniversalIdentifiers = (
  manifests: DerivableManifest[],
): Set<string> =>
  new Set(
    manifests.flatMap((manifest) => [
      ...(manifest.objects ?? []).map((object) => object.universalIdentifier),
      ...(manifest.fields ?? []).map(
        (field) => field.objectUniversalIdentifier,
      ),
      ...(manifest.views ?? []).map((view) => view.objectUniversalIdentifier),
      ...(manifest.pageLayouts ?? [])
        .map((pageLayout) => pageLayout.objectUniversalIdentifier)
        .filter(isDefined),
    ]),
  );

export const buildDerivedUniversalIdentifierCalls = ({
  applicationUniversalIdentifier,
  manifests,
  helpers,
}: {
  applicationUniversalIdentifier: string;
  manifests: DerivableManifest[];
  helpers: DerivedUniversalIdentifierHelpers;
}): Map<string, DerivedUniversalIdentifierCall> => {
  const callByUniversalIdentifier = new Map<
    string,
    DerivedUniversalIdentifierCall
  >();
  const systemViewUniversalIdentifiers = new Set<string>();
  const systemViewKeys = Object.values(SYSTEM_VIEW_KEYS);
  const derivedFieldNames = ['name', ...SYSTEM_FIELD_NAMES];

  for (const objectUniversalIdentifier of collectObjectUniversalIdentifiers(
    manifests,
  )) {
    if (isDefined(helpers.getFieldUniversalIdentifier)) {
      for (const name of derivedFieldNames) {
        const argument = {
          applicationUniversalIdentifier,
          objectUniversalIdentifier,
          name,
        };

        callByUniversalIdentifier.set(
          helpers.getFieldUniversalIdentifier(argument),
          { helperName: 'getFieldUniversalIdentifier', argument },
        );
      }
    }

    if (isDefined(helpers.getSystemViewUniversalIdentifier)) {
      for (const viewKey of systemViewKeys) {
        const argument = {
          objectMetadataApplicationUniversalIdentifier:
            applicationUniversalIdentifier,
          objectUniversalIdentifier,
          viewKey,
        };
        const viewUniversalIdentifier =
          helpers.getSystemViewUniversalIdentifier(argument);

        systemViewUniversalIdentifiers.add(viewUniversalIdentifier);
        callByUniversalIdentifier.set(viewUniversalIdentifier, {
          helperName: 'getSystemViewUniversalIdentifier',
          argument,
        });
      }
    }

    if (isDefined(helpers.getInitialViewUniversalIdentifier)) {
      const argument = {
        viewApplicationUniversalIdentifier: applicationUniversalIdentifier,
        objectUniversalIdentifier,
      };

      callByUniversalIdentifier.set(
        helpers.getInitialViewUniversalIdentifier(argument),
        { helperName: 'getInitialViewUniversalIdentifier', argument },
      );
    }

    if (isDefined(helpers.getSystemRecordPageLayoutUniversalIdentifier)) {
      const argument = {
        objectMetadataApplicationUniversalIdentifier:
          applicationUniversalIdentifier,
        objectUniversalIdentifier,
      };

      callByUniversalIdentifier.set(
        helpers.getSystemRecordPageLayoutUniversalIdentifier(argument),
        {
          helperName: 'getSystemRecordPageLayoutUniversalIdentifier',
          argument,
        },
      );
    }
  }

  const viewFields = manifests.flatMap((manifest) => [
    ...(manifest.views ?? []).flatMap((view) =>
      (view.fields ?? []).map((viewField) => ({
        ...viewField,
        viewUniversalIdentifier: view.universalIdentifier,
      })),
    ),
    ...(manifest.viewFields ?? []),
  ]);

  for (const {
    universalIdentifier,
    viewUniversalIdentifier,
    fieldMetadataUniversalIdentifier,
  } of viewFields) {
    const isSystemView = systemViewUniversalIdentifiers.has(
      viewUniversalIdentifier,
    );
    const systemViewFieldArgument = {
      fieldMetadataApplicationUniversalIdentifier:
        applicationUniversalIdentifier,
      viewUniversalIdentifier,
      fieldMetadataUniversalIdentifier,
    };
    const initialViewFieldArgument = {
      applicationUniversalIdentifier,
      viewUniversalIdentifier,
      fieldMetadataUniversalIdentifier,
    };

    if (
      isSystemView &&
      helpers.getSystemViewFieldUniversalIdentifier?.(
        systemViewFieldArgument,
      ) === universalIdentifier
    ) {
      callByUniversalIdentifier.set(universalIdentifier, {
        helperName: 'getSystemViewFieldUniversalIdentifier',
        argument: systemViewFieldArgument,
      });
    }

    if (
      !isSystemView &&
      helpers.getInitialViewFieldUniversalIdentifier?.(
        initialViewFieldArgument,
      ) === universalIdentifier
    ) {
      callByUniversalIdentifier.set(universalIdentifier, {
        helperName: 'getInitialViewFieldUniversalIdentifier',
        argument: initialViewFieldArgument,
      });
    }
  }

  const indexFields = manifests.flatMap((manifest) =>
    (manifest.indexes ?? []).flatMap((index) =>
      index.fields.map((indexField) => ({
        ...indexField,
        indexUniversalIdentifier: index.universalIdentifier,
      })),
    ),
  );

  for (const {
    universalIdentifier,
    indexUniversalIdentifier,
    fieldUniversalIdentifier,
    subFieldName,
  } of indexFields) {
    const argument = {
      applicationUniversalIdentifier,
      indexUniversalIdentifier,
      fieldUniversalIdentifier,
      ...(isDefined(subFieldName) ? { subFieldName } : {}),
    };

    if (
      helpers.getIndexFieldUniversalIdentifier?.(argument) ===
      universalIdentifier
    ) {
      callByUniversalIdentifier.set(universalIdentifier, {
        helperName: 'getIndexFieldUniversalIdentifier',
        argument,
      });
    }
  }

  return callByUniversalIdentifier;
};
