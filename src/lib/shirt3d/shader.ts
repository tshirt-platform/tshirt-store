/** A cloth-simulated T-shirt (public/mockup/shirt.bin): seams, ribbing and knit are drawn, not modelled */
export const VERTEX_SHADER = `
attribute vec3 position; attribute float occlusion; attribute float back; attribute vec3 normal;
attribute vec2 pattern; attribute vec3 seams;
uniform mat3 uTurn; uniform vec2 uFit;
varying vec3 vNormal, vPlace, vSeams; varying vec2 vPattern; varying float vOcclusion, vBack;
void main() {
  vec3 q = uTurn * position * 65.534;
  vNormal = uTurn * normal; vPlace = q;
  vPattern = pattern * 109.2233; // cm on the flat pattern, from the top of the shoulder
  vSeams = seams * 12.75;        // cm to the collar, the hems and the armholes
  vOcclusion = occlusion; vBack = back * 255.;
  float w = 1. - q.z * .0024;
  gl_Position = vec4(q.xy * uFit, -q.z * .012 * w, w);
}`

export const FRAGMENT_SHADER = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 vNormal, vPlace, vSeams; varying vec2 vPattern; varying float vOcclusion, vBack;
uniform vec3 uColor; uniform sampler2D uFront, uBack; uniform vec4 uFrontArea, uBackArea;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec3 N = normalize(vNormal);
  bool inside = !gl_FrontFacing;
  if (inside) N = -N;
  float px = length(fwidth(vPattern));
  vec2 k = vPattern * vec2(9., 7.);
  float knit = (sin(k.x * 6.283) * .5 + sin(k.y * 6.283 + 3.14 * floor(k.x)) * .5) * clamp(1. - px * 5., 0., 1.);
  float grain = noise(vPattern * 5.) * .6 + noise(vPattern * 17.) * .4 - .5;
  float shade = 1.;
  if (!inside) { // collar band and its seam, twin needle hems, armhole seam
    shade -= .34 * (1. - smoothstep(0., .22, abs(vSeams.x - 2.4)));
    shade += .10 * (1. - smoothstep(0., .25, abs(vSeams.x - 2.05)));
    float e = max(px, .07);
    float stitch = 1. - smoothstep(e * .6, e * 1.4, min(abs(vSeams.y - 2.1), abs(vSeams.y - 2.5)));
    shade -= .17 * stitch * min(1., .12 / e) + .10 * (1. - smoothstep(0., .5, abs(vSeams.y - 2.3)));
    shade += .05 * (1. - smoothstep(0., .5, abs(vSeams.z - .45))) - .26 * (1. - smoothstep(0., .2, vSeams.z));
    if (vSeams.x < 2.4) shade += .08 * sin(atan(vPattern.x, vPattern.y + 6.) * 150.) * clamp(1. - px * 2.5, 0., 1.);
  }
  vec3 base = uColor * (1. + grain * .07 + knit * .05);
  if (inside) base *= .72;
  else {
    vec4 area = vBack > .5 ? uBackArea : uFrontArea;
    vec2 a = (vPattern - area.xy) / area.zw;
    if (vBack > .5) a.x = 1. - a.x;
    if (a.x > 0. && a.x < 1. && a.y > 0. && a.y < 1.) {
      vec4 art = vBack > .5 ? texture2D(uBack, a) : texture2D(uFront, a);
      vec3 ink = art.a > 0. ? pow(art.rgb / art.a, vec3(2.2)) : vec3(0);
      base = mix(base, ink * (1. + grain * .05 + knit * .05), art.a * .97);
    }
  }
  vec3 l = normalize(vec3(-.55, .62, .62));
  float wrap = clamp((dot(N, l) + .35) / 1.35, 0., 1.);
  wrap = wrap * wrap * (3. - 2. * wrap) * .55 + wrap * .45;
  float ao = mix(.32, 1., smoothstep(.12, .98, vOcclusion));
  if (inside) ao *= .42 + .3 * smoothstep(-48., -30., -abs(vPlace.y));
  float sky = .5 + .5 * N.y;
  vec3 ambient = mix(vec3(.17, .17, .19), vec3(.34, .35, .38), sky) + max(0., -N.y) * .10 * uColor;
  vec3 lit = base * (ambient * ao + vec3(1.06, 1.02, .97) * wrap * mix(ao, 1., .35));
  lit += pow(1. - max(N.z, 0.), 3.) * (.05 + .12 * uColor) * ao * (.35 + .65 * sky);
  lit += pow(max(dot(N, normalize(l + vec3(0, 0, 1))), 0.), 14.) * .028 * ao;
  lit *= shade;
  lit = lit / (1. + max(max(lit.r, lit.g), lit.b) * .24) * 1.16;
  gl_FragColor = vec4(pow(clamp(lit, 0., 1.), vec3(1. / 2.2)), 1.);
}`
