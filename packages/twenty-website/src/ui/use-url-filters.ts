'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

// A FilterBar's selection, kept in the URL (?regions=EUROPE,LATAM): one
// comma-joined, sorted param per facet, as the partners directory already
// wrote it, so a filtered list is shareable. Only
// values a facet allows are read, so a stale link can't inject one.

type FacetValues = Record<string, readonly string[]>;

type Selection<Allowed extends FacetValues> = {
  [Key in keyof Allowed]: ReadonlySet<Allowed[Key][number]>;
};

type UrlFilters<Allowed extends FacetValues> = {
  clearAll: () => void;
  hasAny: boolean;
  selected: Selection<Allowed>;
  toggle: (facetKey: string, value: string) => void;
};

const readSelection = (
  allowed: FacetValues,
  params: { get: (key: string) => string | null },
): Record<string, ReadonlySet<string>> => {
  const result: Record<string, ReadonlySet<string>> = {};
  for (const [key, values] of Object.entries(allowed)) {
    const raw = params.get(key);
    result[key] = new Set(
      raw === null
        ? []
        : raw
            .split(',')
            .map((value) => value.trim())
            .filter((value) => values.includes(value)),
    );
  }
  return result;
};

// Pass a module constant: its identity keys the parsing.
export const useUrlFilters = <Allowed extends FacetValues>(
  allowed: Allowed,
): UrlFilters<Allowed> => {
  const params = useSearchParams();

  const selected = useMemo(
    () => readSelection(allowed, params) as Selection<Allowed>,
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
    (facetKey: string, value: string) => {
      const latest = readSelection(
        allowed,
        new URLSearchParams(window.location.search),
      );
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
