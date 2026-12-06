import type * as THREE from 'three';

// A run of vertices that came from one mesh of the GLB.
export type GeometryPart = { start: number; count: number };

// The parts of a geometry merged from several meshes (load-glb-geometry
// records them); none for one mesh.
export const readGeometryParts = (
  geometry: THREE.BufferGeometry,
): GeometryPart[] => {
  const parts: unknown = geometry.userData.parts;
  return Array.isArray(parts) && parts.length > 1
    ? (parts as GeometryPart[])
    : [];
};
