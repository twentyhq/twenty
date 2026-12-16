import * as THREE from 'three';

// Lit into a grey value; raise `uBase` to make a solid's dots bigger.
export const createHalftoneToneMaterial = (base: number, lit: number) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: base },
      uLit: { value: lit },
      uLight: { value: new THREE.Vector3(-0.5, 0.9, 0.45).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uBase; uniform float uLit; uniform vec3 uLight;
      varying vec3 vNormal;
      void main() {
        float diffuse = max(dot(normalize(vNormal), uLight), 0.0);
        gl_FragColor = vec4(vec3(uBase + uLit * diffuse), 1.0);
      }`,
  });
