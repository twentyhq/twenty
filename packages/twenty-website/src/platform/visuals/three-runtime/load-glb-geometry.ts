import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { createBoundedFailureCache } from '../engine/bounded-failure-cache';
import { mergeGeometries } from './merge-geometries';

export type LoadGlbGeometryOptions = {
  // Geometry is recentered and scaled so this value is its bounding-sphere
  // radius target — model scale becomes a config knob, not asset trivia.
  scaleTarget?: number;
  // The studio-era normalization some authored models were posed against:
  // scale by max dimension (target 2.75) and skip the thinnest-axis
  // rotation.
  legacyNormalization?: boolean;
  postRotateZ?: number;
};

const DEFAULT_SCALE_TARGET = 1.6;
const LEGACY_SCALE_TARGET = 2.75;
const FAILURE_CACHE_SIZE = 32;

// The halftone material never samples model textures; routing image URLs
// to a 1x1 transparent PNG keeps GLB loads from fetching dead weight.
const EMPTY_TEXTURE_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO8B7Q8AAAAASUVORK5CYII=';

const geometryCache = new Map<string, Promise<THREE.BufferGeometry>>();
const failureCache = createBoundedFailureCache(FAILURE_CACHE_SIZE);

function normalizeGeometry(
  geometry: THREE.BufferGeometry,
  {
    scaleTarget,
    legacyNormalization = false,
    postRotateZ = 0,
  }: LoadGlbGeometryOptions,
): THREE.BufferGeometry {
  geometry.computeBoundingBox();

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  geometry.boundingBox?.getCenter(center);
  geometry.boundingBox?.getSize(size);
  geometry.translate(-center.x, -center.y, -center.z);

  if (!legacyNormalization) {
    // Flat models author best facing the camera: rotate the thinnest axis
    // toward the viewer (ported behavior the model poses depend on).
    const dimensions = [size.x, size.y, size.z];
    const thinnestAxis = dimensions.indexOf(Math.min(...dimensions));
    if (thinnestAxis === 0) {
      geometry.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    } else if (thinnestAxis === 1) {
      geometry.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    }
  }

  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const radius = geometry.boundingSphere?.radius || 1;
  const scale = legacyNormalization
    ? (scaleTarget ?? LEGACY_SCALE_TARGET) /
      Math.max(size.x, size.y, size.z, 0.001)
    : (scaleTarget ?? DEFAULT_SCALE_TARGET) / radius;
  geometry.scale(scale, scale, scale);

  geometry.computeBoundingBox();
  const recenter = new THREE.Vector3();
  geometry.boundingBox?.getCenter(recenter);
  geometry.translate(-recenter.x, -recenter.y, -recenter.z);

  if (postRotateZ !== 0) {
    geometry.rotateZ(postRotateZ);
  }

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

// Loads a (non-Draco) GLB, merges its meshes in world space, recenters and
// scales. Cached per url+target; failures are remembered so a broken asset
// doesn't refetch every mount.
export function loadGlbGeometry(
  url: string,
  options: LoadGlbGeometryOptions = {},
): Promise<THREE.BufferGeometry> {
  const cacheKey = `${url}#${JSON.stringify(options)}`;

  if (failureCache.has(cacheKey)) {
    return Promise.reject(new Error(`GLB previously failed: ${url}`));
  }

  const cached = geometryCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const loadingManager = new THREE.LoadingManager();
  loadingManager.setURLModifier((assetUrl) =>
    /\.(png|jpe?g|webp|gif|bmp)$/i.test(assetUrl)
      ? EMPTY_TEXTURE_DATA_URL
      : assetUrl,
  );

  const promise = new GLTFLoader(loadingManager)
    .loadAsync(url)
    .then((gltf) => {
      gltf.scene.updateMatrixWorld(true);

      const geometries: THREE.BufferGeometry[] = [];
      gltf.scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || !object.geometry) {
          return;
        }
        const geometry = (object.geometry as THREE.BufferGeometry).clone();
        if (!geometry.attributes.normal) {
          geometry.computeVertexNormals();
        }
        geometry.applyMatrix4(object.matrixWorld);
        geometries.push(geometry);
      });

      if (geometries.length === 0) {
        throw new Error(`GLB contains no mesh geometry: ${url}`);
      }

      return normalizeGeometry(mergeGeometries(geometries), options);
    })
    .catch((error: unknown) => {
      geometryCache.delete(cacheKey);
      failureCache.add(cacheKey);
      throw error;
    });

  geometryCache.set(cacheKey, promise);
  return promise;
}
