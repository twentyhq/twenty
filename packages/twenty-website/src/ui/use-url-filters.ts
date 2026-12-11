'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type FilterToggleTarget } from './filter-facet';

type FacetValues = Record<string, readonly string[]>;

type Selection<Allowed extends FacetValues> = {
  [Key in keyof Allowed]: ReadonlySet<Allowed[Key][number]>;
};

type UrlFilters<Allowed extends FacetValues> = {
  clearAll: () => void;
  hasAny: boolean;
  selected: Selection<Allowed>;
  toggle: (target: FilterToggleTarget) => void;
};

type ReadSelectionArgs = {
  allowed: FacetValues;
  params: { get: (key: string) => string | null };
};

const readFacet = (raw: string | null, values: readonly string[]) => {
  if (!isDefined(raw)) {
    return new Set<string>();
  }

  return new Set(
    raw
      .split(',')
      .map((value) => value.trim())
      .filter((value) => values.includes(value)),
  );
};

const readSelection = ({
  allowed,
  params,
}: ReadSelectionArgs): Record<string, ReadonlySet<string>> => {
  const result: Record<string, ReadonlySet<string>> = {};
  for (const [key, values] of Object.entries(allowed)) {
    result[key] = readFacet(params.get(key), values);
  }
  return result;
};

export const useUrlFilters = <Allowed extends FacetValues>(
  allowed: Allowed,
): UrlFilters<Allowed> => {
  const params = useSearchParams();

  const selected = useMemo(
    () => readSelection({ allowed, params }) as Selection<Allowed>,
    [allowed, params],
  );

  const write = useCallback(
    (next: Record<string, ReadonlySet<string>>) => {
      const query = new URLSearchParams(window.location.search);
      for (const key of Object.keys(allowed)) {
        const values = next[key] ?? new Set<string>();
        if (values.size === 0) {
          query.delete(key);
        } else {
          query.set(key, [...values].toSorted().join(','));
        }
      }
      const text = query.toString();
      window.history.replaceState(
        null,
        '',
        text ? `?${text}` : window.location.pathname,
      );
    },
    [allowed],
  );

  const toggle = useCallback(
    ({ facetKey, value }: FilterToggleTarget) => {
      const latest = readSelection({
        allowed,
        params: new URLSearchParams(window.location.search),
      });
      const current = new Set<string>(latest[facetKey] ?? []);
      if (current.has(value)) {
        current.delete(value);
      } else {
        current.add(value);
      }
      write({ ...latest, [facetKey]: current });
    },
    [allowed, write],
  );

  const clearAll = useCallback(() => write({}), [write]);

  return {
    clearAll,
    hasAny: Object.values(selected).some((values) => values.size > 0),
    selected,
    toggle,
  };
};
