import { type CollectedTokenLeaf } from '../types/CollectedTokenLeaf';
import { quoteSingle } from './quoteSingle';

export const renderStaticTokenValue = ({
  leaf,
  scheme,
}: {
  leaf: CollectedTokenLeaf;
  scheme: 'light' | 'dark';
}): string => {
  const value = scheme === 'light' ? leaf.light : leaf.dark;
  return leaf.unit === 'number' ? String(Number(value)) : quoteSingle(value);
};
