// Vertex shader - simple fullscreen quad
export const vertexShader = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

// Wave simulation shader using velocity-based approach
// R = height (0.5 = zero), G = velocity (0.5 = zero)
export const waveShader = `
precision highp float;

uniform sampler2D u_state;
uniform vec2 u_resolution;
uniform float u_damping;

uniform vec4 u_objects[50];
uniform int u_objectCount;

uniform vec4 u_impulses[10];
uniform int u_impulseCount;

varying vec2 v_uv;

float decode(float v) { return v * 2.0 - 1.0; }
float encode(float v) { return clamp(v * 0.5 + 0.5, 0.0, 1.0); }

void main() {
  vec2 texel = 1.0 / u_resolution;
  vec4 state = texture2D(u_state, v_uv);
  float height = decode(state.r);
  float vel = decode(state.g);

  // Sample neighbors
  float hL = decode(texture2D(u_state, v_uv - vec2(texel.x, 0.0)).r);
  float hR = decode(texture2D(u_state, v_uv + vec2(texel.x, 0.0)).r);
  float hU = decode(texture2D(u_state, v_uv - vec2(0.0, texel.y)).r);
  float hD = decode(texture2D(u_state, v_uv + vec2(0.0, texel.y)).r);

  // Wave physics: acceleration from laplacian
  float c = 0.3;
  float laplacian = hL + hR + hU + hD - 4.0 * height;
  vel += c * c * laplacian;
  vel *= u_damping;
  height += vel;

  // Object disturbances
  vec2 pixelPos = v_uv * u_resolution;
  for (int i = 0; i < 50; i++) {
    if (i >= u_objectCount) break;
    vec4 obj = u_objects[i];
    float dist = distance(pixelPos, obj.xy);
    float radius = obj.z;
    float objVel = obj.w;

    // Wake behind moving objects
    if (dist < radius * 3.0 && objVel > 0.05) {
      float strength = (1.0 - dist / (radius * 3.0)) * objVel * 0.008;
      vel -= strength;
    }
    // Displacement around objects
    if (dist < radius * 1.5) {
      float push = (1.0 - dist / (radius * 1.5)) * 0.15;
      height = mix(height, -0.3, push);
    }
  }

  // Collision impulses
  for (int i = 0; i < 10; i++) {
    if (i >= u_impulseCount) break;
    vec4 imp = u_impulses[i];
    float dist = distance(pixelPos, imp.xy);
    float radius = 50.0;
    if (dist < radius) {
      float falloff = 1.0 - dist / radius;
      vel += falloff * falloff * imp.z * 0.8;
    }
  }

  height = clamp(height, -0.8, 0.8);
  vel = clamp(vel, -0.5, 0.5);

  gl_FragColor = vec4(encode(height), encode(vel), 0.0, 1.0);
}
`

// Render shader - visualizes the water surface
export const renderShader = `
precision highp float;

uniform sampler2D u_heightMap;
uniform vec2 u_resolution;
uniform float u_time;

varying vec2 v_uv;

void main() {
  // Decode height from 0-1 texture to -1 to +1
  float h = texture2D(u_heightMap, v_uv).r * 2.0 - 1.0;

  // Calculate normals from height differences for lighting
  vec2 texel = 1.0 / u_resolution;
  float hL = texture2D(u_heightMap, v_uv - vec2(texel.x, 0.0)).r * 2.0 - 1.0;
  float hR = texture2D(u_heightMap, v_uv + vec2(texel.x, 0.0)).r * 2.0 - 1.0;
  float hU = texture2D(u_heightMap, v_uv - vec2(0.0, texel.y)).r * 2.0 - 1.0;
  float hD = texture2D(u_heightMap, v_uv + vec2(0.0, texel.y)).r * 2.0 - 1.0;

  vec3 normal = normalize(vec3(hL - hR, hU - hD, 0.3));

  // Base water colors
  vec3 deepColor = vec3(0.10, 0.18, 0.20);
  vec3 shallowColor = vec3(0.22, 0.32, 0.35);
  float distFromCenter = length(v_uv - 0.5) * 1.2;
  vec3 baseColor = mix(deepColor, shallowColor, distFromCenter);

  // Lighting
  vec3 lightDir = normalize(vec3(0.3, 0.5, 1.0));
  float diffuse = max(dot(normal, lightDir), 0.0);

  // Specular highlights
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 reflectDir = reflect(-lightDir, normal);
  float spec = pow(max(dot(viewDir, reflectDir), 0.0), 32.0);

  vec3 color = baseColor * (0.7 + diffuse * 0.4);
  color += vec3(0.5, 0.7, 0.8) * spec * 0.5;

  // Height-based coloring
  if (h > 0.02) {
    color = mix(color, vec3(0.35, 0.65, 0.75), h * 1.5);
  } else if (h < -0.02) {
    color = mix(color, vec3(0.05, 0.10, 0.12), -h * 1.5);
  }

  // Subtle vignette
  color *= 1.0 - distFromCenter * 0.2;

  gl_FragColor = vec4(color, 1.0);
}
`

// Simple copy shader for debugging
export const copyShader = `
precision highp float;
uniform sampler2D u_texture;
varying vec2 v_uv;

void main() {
  gl_FragColor = texture2D(u_texture, v_uv);
}
`
