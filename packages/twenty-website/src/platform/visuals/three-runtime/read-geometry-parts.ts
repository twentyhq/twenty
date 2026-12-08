import type * as THREE from 'three';

export type GeometryPart = { start: number; count: number };

export const readGeometryParts = (
  geometry: THREE.BufferGeometry,
): GeometryPart[] => {
  const parts: unknown = geometry.userData.parts;
  return Array.isArray(parts) && parts.length > 1
    ? (parts as GeometryPart[])
    : [];
};
