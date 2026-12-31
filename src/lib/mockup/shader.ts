/**
 * Dyes the shirt of a split photo and prints the design on it, in linear light.
 * tshirt-render draws the same picture on the server (app/compose.py): keep the two in step.
 */
export const VERTEX_SHADER = `#version 300 es
out vec2 t;
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.;
  t = p;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0, 1);
}`

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform sampler2D uCloth, uPlate, uMaps, uArt, uFront, uKnit;
uniform highp sampler2D uLookup;
uniform vec3 uColor, uTint;
uniform float uWhite, uDark, uLit;
uniform vec2 uAway, uPhoto, uOut; // sizes in pixels
uniform vec4 uView;               // x, y, width, height of the visible part, 0..1
in vec2 t;
out vec4 o;

const vec3 LUMA = vec3(.22, .71, .07);
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }

// The maps picture holds four: cut-out, light / broad light, fold height
float quarter(vec2 p, vec2 cell, float lod) {
  p = clamp(p, vec2(.004), vec2(.996));
  return textureLod(uMaps, (p + cell) * .5, lod).r;
}
float light(float v) { return v * v * 2.; }

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// Which point of the print lies here. Bilinear by hand: float textures need no filter extension this way
vec2 place(vec2 p) {
  vec2 size = vec2(textureSize(uLookup, 0)), q = clamp(p * size - .5, vec2(0.), size - 1.001);
  ivec2 i = ivec2(q);
  vec2 f = q - vec2(i);
  vec2 a = texelFetch(uLookup, i, 0).xy, b = texelFetch(uLookup, i + ivec2(1, 0), 0).xy;
  vec2 c = texelFetch(uLookup, i + ivec2(0, 1), 0).xy, d = texelFetch(uLookup, i + ivec2(1, 1), 0).xy;
  if (min(min(a.x, b.x), min(c.x, d.x)) < -5.) return vec2(-9.);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Ink creeps a little along the fibres, so corners round off. Inside the print the colours stay sharp
vec4 crept(vec2 u, vec2 fw) {
  vec2 size = vec2(textureSize(uArt, 0));
  float lod = max(0., log2(max(fw.x * size.x, fw.y * size.y)) - .25);
  vec4 sharp = textureLod(uArt, u, lod);
  vec2 d = 1.12 * max(vec2(.3 / 350., .3 / 500.), .4 * fw);
  vec4 soft = (sharp + textureLod(uArt, u + d, lod) + textureLod(uArt, u - d, lod)
             + textureLod(uArt, u + vec2(d.x, -d.y), lod) + textureLod(uArt, u - vec2(d.x, -d.y), lod)) * .2;
  vec4 color = mix(soft, sharp, sharp.a);
  return vec4(color.rgb / max(color.a, 1e-4), soft.a);
}
float fold_height(vec2 p) { return light(quarter(p, vec2(1, 1), 4.2)); }

void main() {
  vec2 p = uView.xy + t * uView.zw;
  float lod = max(0., log2(uPhoto.x * uView.z / uOut.x));
  vec3 base = toLinear(texture(uCloth, p).rgb), plate = toLinear(texture(uPlate, p).rgb);
  float alpha = quarter(p, vec2(0, 0), lod);
  float shade = light(quarter(p, vec2(1, 0), lod)), broad = max(light(quarter(p, vec2(0, 1), lod)), .004);
  float fold = clamp(shade / broad, .2, 2.4);

  // Folds push the cloth, and the ink on it, sideways
  vec2 e = 14. / uPhoto;
  vec2 slope = vec2(fold_height(p + vec2(e.x, 0)) - fold_height(p - vec2(e.x, 0)),
                    fold_height(p + vec2(0, e.y)) - fold_height(p - vec2(0, e.y)));
  slope = clamp(slope, -.35, .35);
  vec2 u = place(p + slope * .012 * vec2(1., uPhoto.x / uPhoto.y));
  vec2 k = u * vec2(300., 520.), fw = max(fwidth(u), vec2(1e-5));

  // The knit fades in only when the view is close enough to see it
  float show = smoothstep(2., 5.5, uOut.x / (uView.z * uPhoto.x) * .9);
  float row = k.y + abs(fract(k.x) - .5) * .9, loop = .5 + .5 * cos(6.2832 * row);
  float rib = smoothstep(0., .35, abs(fract(k.x) - .5) * 2.);
  float loops = mix(1., .80 + .20 * loop * (.55 + .45 * rib) + .05 * noise(k * .8), show);
  float yarn = (texture(uKnit, p * uPhoto / 512.).r * 255. - 128.) / 127. * 2.5;

  float inkLight = 1.;
  vec3 cloth, illum = vec3(1.);
  if (uDark > .5) {
    inkLight = uLit * pow(clamp(broad, .12, 1.6), .42) * pow(fold, .42);
    float up = smoothstep(.03, .3, dot(uColor, LUMA));
    float bright = pow(clamp(broad, .1, 1.5), .30) * pow(fold, .34) * uLit * 1.2;
    cloth = base * (1. - up * .6) + max(uColor - .0103, 0.) * mix(inkLight * 1.25, bright, up);
  } else {
    // The white shirt already recorded the light of the place: its colour, its falloff, its folds
    vec3 soft = toLinear(textureLod(uCloth, p, lod + 3.).rgb);
    float y = dot(base, LUMA);
    illum = soft / max(dot(soft, LUMA), .002) * y / .86 * pow(fold, .22);
    float lift = smoothstep(1.02, 1.45, fold) * broad;
    cloth = uColor * .98 * illum + .010 * y + lift * .055 * illum;
    cloth = mix(cloth, base, uWhite);
  }
  cloth *= mix(1., loops, .55) * (1. + mix(.025, .060, uDark) * yarn);

  // Ink is never pure black or white, and is slightly eaten by the fibres
  vec3 result = cloth;
  vec2 rim = clamp(min(u, 1. - u) / fw + .5, 0., 1.);
  float edge = rim.x * rim.y * step(max(fw.x, fw.y), .12); // the lookup jumps where the mesh ends
  vec4 art = crept(clamp(u, 0., 1.), fw);
  art.a = clamp(art.a + .3 * yarn * art.a * (1. - art.a), 0., 1.) * edge; // the rim frays along the yarns
  if (art.a > .002) {
    vec3 ink = toLinear(clamp(art.rgb, 0., 1.));
    float y = dot(ink, LUMA), side = clamp(u.x, 0., 1.);
    ink = .009 + mix(vec3(y), ink, .93) * mix(.95, .87, uDark);
    float turned = 1. - uAway.x * pow(1. - side, 2.) - uAway.y * pow(side, 2.);
    // Folds darken ink as they darken the cloth
    float relief = pow(clamp(fold, .4, 1.6), mix(.6, .35, uDark)) * pow(clamp(broad, .5, 1.6), .15);
    ink *= turned * relief * (uDark > .5 ? uTint * inkLight : illum * pow(fold, .3)) * (1. + mix(.090, .035, uDark) * yarn) * mix(1., loops, .8);
    ink += .011 * clamp(broad * fold, 0., 1.) * (1. - y);
    ink += (1. - uDark) * smoothstep(1.02, 1.45, fold) * broad * .05;
    float cover = art.a * (mix(.992, .955, uDark) + .035 * min(yarn, 0.)) * mix(1., .90 + .10 * loop, show);
    cover *= mix(1., .985, smoothstep(1.2, 1.7, fold));
    result = mix(cloth, ink, clamp(cover, 0., 1.));
  }

  // A black shirt that stays near black keeps the photo's own edge; brighter ones need the clean plate
  float off = uDark > .5 ? smoothstep(.02, .12, dot(uColor, LUMA)) : 1.;
  vec3 c = mix(mix(base, plate, off), result, alpha);
  vec4 front = texture(uFront, p);
  c = mix(c, toLinear(front.rgb), front.a);
  o = vec4(toSrgb(c) + (hash(p * uPhoto * 1.7) - .5) * .012 * alpha, 1.);
}`
