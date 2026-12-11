/**
 * Fondo animado del HackMeThon 3 · Below Surface (WebGL, un solo shader de pantalla completa).
 * Superficie con nebulosa y el submarino FOSA-09, inmersión, descenso con fauna abisal
 * (medusas, rape, anguila, tentáculos y "lo que duerme en la fosa") y aterrizaje en el lecho.
 * uDive < 0: en superficie · 0..3: se sumerge · 3..6.2: descenso (6.2 = toca fondo).
 * Generado a partir de src/ui/LobbyHero.ts del juego (HackMeThon_3).
 */
export const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';

export const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uSubX;
uniform float uSubScale;
uniform float uDive;   // seconds since the dive started, < 0 while idle

const float HULL_R = 0.112;
const float DECK_TOP = 0.138;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.7);
    a *= 0.5;
  }
  return v;
}

float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.07 + vec2(5.3, 11.9);
    a *= 0.5;
  }
  return v;
}

float ridge(vec2 p) {
  return 1.0 - abs(noise(p) * 2.0 - 1.0);
}

float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// ---------------------------------------------------------------- SKY
vec3 sky(vec2 p, float aspect) {
  float t = uTime;
  vec3 col = mix(vec3(0.085, 0.036, 0.150), vec3(0.030, 0.014, 0.070), smoothstep(0.42, 1.0, p.y));

  // Magenta nebula core (upper centre), broken up by two noise octaves
  vec2 nc = vec2((p.x - aspect * 0.50) / max(aspect, 1.0) * 1.55, p.y - 0.80);
  float blob = exp(-dot(nc * vec2(1.25, 1.55), nc * vec2(1.25, 1.55)) * 2.6);
  float n1 = fbm(p * 2.1 + vec2(t * 0.006, 0.0));
  float n2 = fbm(p * 5.3 + n1 * 1.7 - vec2(0.0, t * 0.004));
  float dens = smoothstep(0.16, 0.95, blob * (0.45 + 1.05 * n1) + (n2 - 0.5) * 0.30);
  vec3 neb = mix(vec3(0.34, 0.07, 0.44), vec3(1.00, 0.27, 0.58), smoothstep(0.25, 0.8, n2));
  col += neb * dens * 0.80;
  col += vec3(0.20, 0.05, 0.26) * blob * 0.45;

  // Glitter dust concentrated inside the nebula
  vec2 gc = floor(gl_FragCoord.xy / max(1.0, floor(uRes.y / 520.0)));
  float g = hash(gc * 0.731);
  float sparkle = step(0.988 - dens * 0.10, g);
  float tw = 0.55 + 0.45 * sin(t * 2.2 + g * 420.0);
  col += vec3(1.0, 0.78, 0.94) * sparkle * tw * (0.20 + 1.05 * dens);

  // Sparse bright stars
  vec2 sc = p * 46.0;
  vec2 si = floor(sc);
  float sh = hash(si + 3.7);
  vec2 sp = fract(sc) - 0.5 - (vec2(hash(si + 1.1), hash(si + 8.3)) - 0.5) * 0.7;
  float star = smoothstep(0.085, 0.0, length(sp)) * step(0.93, sh);
  col += vec3(1.0, 0.92, 1.0) * star * (0.5 + 0.5 * sin(t * 1.4 + sh * 60.0));

  // Storm clouds hugging the horizon
  float cl = fbm(vec2(p.x * 1.35 + t * 0.012, p.y * 3.6 - t * 0.004));
  float cloud = smoothstep(0.46, 0.78, cl) * smoothstep(0.86, 0.50, p.y);
  col = mix(col, vec3(0.115, 0.085, 0.175) + 0.05 * cl, cloud * 0.62);

  // Soft pink haze right above the water
  col += vec3(0.22, 0.08, 0.24) * exp(-max(p.y - 0.44, 0.0) * 13.0) * 0.55;
  return col;
}

// ---------------------------------------------------------------- SEA (surface, seen from above)
vec3 sea(vec2 p, float aspect, float horizon, float patchAmt, float patchW) {
  float t = uTime;
  float d = max(horizon - p.y, 0.0);
  float z = 1.0 / (d + 0.035);
  vec2 w = vec2((p.x - aspect * 0.5) * z * 0.62, z * 0.62 + t * 0.28);

  float swell = fbm(vec2(w.x * 0.55, w.y * 0.55 - t * 0.10));
  float chop = fbm3(w * 1.7 + vec2(t * 0.12, 0.0));
  float shade = 0.45 + 0.95 * swell * (0.6 + 0.6 * chop);

  vec3 deepCol = mix(vec3(0.030, 0.110, 0.150), vec3(0.020, 0.072, 0.105), smoothstep(0.0, 0.46, d));
  vec3 col = deepCol * shade;

  // Nebula reflected in the swell near the horizon (lilac streaks)
  float streak = pow(noise(vec2(w.x * 1.6, w.y * 5.5)), 3.0);
  col += vec3(0.62, 0.34, 0.78) * streak * exp(-d * 9.0) * 0.85;
  col += vec3(0.20, 0.07, 0.24) * exp(-d * 16.0) * 0.55;

  // Foam lace: product of two warped ridged noises gives the cellular look
  vec2 fw = w * 3.4;
  fw += 0.55 * vec2(fbm3(fw * 0.7 + 7.3), fbm3(fw * 0.7 + 2.9));
  float lace = ridge(fw) * ridge(fw * 1.93 + 5.1);
  float bands = smoothstep(0.34, 0.62, fbm(vec2(w.x * 0.42, w.y * 0.55 - t * 0.06)));
  float foam = smoothstep(0.46, 0.80, lace) * bands;
  foam *= smoothstep(0.0, 0.06, d);
  col = mix(col, vec3(0.80, 0.90, 0.93), foam * 0.88);

  // Breaking crest lines
  float crest = smoothstep(0.93, 1.0, sin(w.y * 2.6 + swell * 5.0)) * smoothstep(0.52, 0.75, chop);
  col = mix(col, vec3(0.95, 0.97, 1.0), crest * 0.75 * smoothstep(0.01, 0.10, d));

  // Churned foam where the submarine sits / has just gone under
  float dx = (p.x - aspect * uSubX) / patchW;
  float patch = exp(-dx * dx * 1.3) * exp(-d * 30.0) * patchAmt;
  col = mix(col, vec3(0.86, 0.93, 0.96), clamp(patch * (0.35 + 0.9 * lace + 0.4 * chop), 0.0, 0.92));
  return col;
}

// ---------------------------------------------------------------- SUBMARINE "FOSA-09 MK-IV"
// Same silhouette as the in-game exterior model (ExteriorAbyss.ts): stubby ringed pressure hull,
// saddle ballast tanks, bulbous bow dome with brass ring, boxy console-metal sail with the green lamp,
// brass ID plate, periscope / radar T / snorkel / whip, folded robotic arm, ducted stern and landing skids.
// Local space: bow at x = -1, stern at x = +1, hull axis on y = 0 (units = half hull length).
struct Parts {
  float hull; float deck; float sail; float steel; float lamps;
  float masts; float rail; float arm; float joints;
};

float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

Parts subParts(vec2 q) {
  Parts s;
  float t = uTime;
  float body = sdBox(q - vec2(-0.02, 0.0), vec2(0.72, 0.20), 0.14);
  vec2 bq = (q - vec2(-0.79, -0.005)) / vec2(0.205, 0.19);
  float bow = (length(bq) - 1.0) * 0.19;
  float sx = clamp((q.x - 0.62) / 0.30, 0.0, 1.0);
  float stern = max(abs(q.y + 0.005) - mix(0.18, 0.075, sx), max(0.62 - q.x, q.x - 0.93));
  s.hull = min(min(body, bow), stern);

  s.deck = sdBox(q - vec2(-0.03, 0.212), vec2(0.62, 0.024), 0.01);
  s.sail = min(sdBox(q - vec2(0.03, 0.37), vec2(0.165, 0.14), 0.07),
               sdBox(q - vec2(0.22, 0.43), vec2(0.07, 0.011), 0.008));          // fairwater planes

  float st = sdBox(q - vec2(0.03, 0.515), vec2(0.15, 0.012), 0.006);             // sail cap
  st = min(st, sdBox(q - vec2(0.955, -0.005), vec2(0.04, 0.115), 0.02));        // ducted propeller
  st = min(st, sdBox(q - vec2(-0.03, -0.285), vec2(0.52, 0.014), 0.012));       // landing skid
  st = min(st, sdBox(q - vec2(-0.40, -0.235), vec2(0.016, 0.05), 0.0));
  st = min(st, sdBox(q - vec2(0.32, -0.235), vec2(0.016, 0.05), 0.0));
  s.steel = st;
  s.lamps = min(sdBox(q - vec2(-0.93, 0.085), vec2(0.032, 0.024), 0.01),
                sdBox(q - vec2(-0.93, -0.095), vec2(0.032, 0.024), 0.01));

  float m = sdBox(q - vec2(-0.07, 0.62), vec2(0.0065, 0.10), 0.0);              // periscope
  m = min(m, sdBox(q - vec2(-0.075, 0.725), vec2(0.024, 0.017), 0.004));
  m = min(m, sdBox(q - vec2(0.01, 0.60), vec2(0.0065, 0.08), 0.0));             // radar mast
  m = min(m, sdBox(q - vec2(0.01, 0.68), vec2(0.012 + 0.05 * abs(cos(t * 1.8)), 0.009), 0.003));
  m = min(m, sdBox(q - vec2(0.085, 0.585), vec2(0.017, 0.065), 0.004));        // snorkel
  m = min(m, sdBox(q - vec2(0.145, 0.67), vec2(0.004, 0.15), 0.0));             // whip antenna
  s.masts = m;

  s.rail = 1.0;
  if (q.y > 0.236 && q.y < 0.316 && q.x > 0.24 && q.x < 0.58) {
    float top = abs(q.y - 0.305) - 0.006;
    float post = abs(mod(q.x - 0.24, 0.068) - 0.034) - 0.0055;
    s.rail = min(top, max(post, q.y - 0.31));
  }

  vec2 a0 = vec2(-0.30, 0.245);
  vec2 a1 = vec2(-0.43, 0.40);
  vec2 a2 = vec2(-0.58, 0.285);
  s.arm = min(min(sdSeg(q, a0, a1), sdSeg(q, a1, a2)) - 0.018,
              min(sdSeg(q, a2, a2 + vec2(-0.035, -0.05)), sdSeg(q, a2, a2 + vec2(0.01, -0.06))) - 0.009);
  s.joints = min(min(length(q - a0) - 0.036, length(q - a1) - 0.032), length(q - a2) - 0.026);
  return s;
}

float subUnion(Parts s) {
  float b = min(min(s.hull, s.deck), min(s.sail, min(s.steel, s.lamps)));
  return min(b, min(min(s.masts, s.rail), min(s.arm, s.joints)));
}

// under: 0 = surfaced at night (pink nebula rim light, systems idle),
//        1 = submerged (teal down-light, floodlights / portholes / nav lights on)
// dark:  0..1 how much the ambient light has faded with depth (lights keep glowing)
vec4 submarine(vec2 q, float px, float under, float dark, float spin, out vec3 glow) {
  glow = vec3(0.0);
  if (abs(q.x) > 1.25 || q.y > 1.0 || q.y < -0.45) return vec4(0.0);
  float t = uTime;
  float lit = smoothstep(0.04, 0.55, under);
  float strobe = step(0.86, fract(t * 0.55));

  vec2 lampP = vec2(-0.095, 0.445);
  vec2 redP = vec2(-0.075, 0.755);
  vec2 sternP = vec2(0.955, 0.125);
  vec2 strobeP = vec2(0.145, 0.825);
  vec2 fA = vec2(-0.955, 0.085);
  vec2 fB = vec2(-0.955, -0.095);
  glow += vec3(0.35, 1.00, 0.55) * exp(-length(q - lampP) * 13.0) * 0.75;
  glow += vec3(1.00, 0.16, 0.22) * exp(-length(q - redP) * 40.0) * (0.35 + 0.65 * lit);
  glow += vec3(1.00, 0.62, 0.22) * exp(-length(q - sternP) * 34.0) * lit;
  glow += vec3(0.55, 1.00, 0.95) * (exp(-length(q - fA) * 16.0) + exp(-length(q - fB) * 16.0)) * lit * 0.9;
  glow += vec3(0.40, 0.95, 0.90) * exp(-abs(q.y - 0.075) * 22.0) * step(abs(q.x + 0.02), 0.58) * lit * 0.10;
  glow += vec3(1.00, 0.45, 0.80) * exp(-length(q - strobeP) * 30.0) * strobe * 1.2;

  Parts s = subParts(q);
  float body = min(min(s.hull, s.deck), min(s.sail, min(s.steel, s.lamps)));
  float thin = min(min(s.masts, s.rail), min(s.arm, s.joints));
  float sdAll = min(body, thin);
  float cover = smoothstep(px, -px, sdAll);
  if (cover <= 0.0) return vec4(0.0);

  vec3 brass = vec3(0.71, 0.52, 0.17);
  vec3 steel = vec3(0.10, 0.115, 0.11);
  float inHull = step(s.hull, 0.0) * (1.0 - step(s.deck, 0.0));
  float n = clamp(q.y / 0.20, -1.0, 1.0);
  float shade = 0.40 + 0.95 * smoothstep(-1.0, 1.0, n);

  // Hull: dark petrol-green paint with blocky rust patches (nod to the in-game pixel texture)
  vec3 paint = vec3(0.060, 0.100, 0.093);
  vec3 col = paint * shade;
  float rn = hash(floor(q * 46.0));
  float rustZone = smoothstep(0.42, 0.72, noise(q * vec2(6.0, 9.0) + 2.0));
  col = mix(col, vec3(0.21, 0.10, 0.055) * shade, rustZone * step(0.42, rn) * 0.6);
  col *= 0.86 + 0.26 * rn;

  float tank = sdBox(q - vec2(-0.05, -0.075), vec2(0.64, 0.085), 0.08);          // saddle ballast tanks
  col *= 1.0 - 0.16 * step(tank, 0.0);
  col *= 1.0 - 0.55 * smoothstep(0.008, 0.0, abs(tank));
  float ring = step(abs(fract((q.x + 0.06) * 5.0) - 0.5), 0.035) * step(abs(q.x + 0.02), 0.62);
  col *= 1.0 - 0.50 * ring;                                                     // welded pressure rings
  col = mix(col, brass * (0.45 + 0.75 * smoothstep(-1.0, 1.0, n)), step(abs(q.x + 0.665), 0.017));
  col = mix(col, brass * 0.9, step(length(q - vec2(-0.975, -0.005)), 0.042));   // sonar nose boss
  float ph = length(vec2((fract((q.x + 0.16) * 5.0) - 0.5) / 5.0, q.y - 0.075));
  float port = smoothstep(0.026, 0.019, ph) * step(abs(q.x + 0.02), 0.55);
  col = mix(col, vec3(0.02, 0.04, 0.05), port);
  col *= inHull;
  vec3 outCol = col;

  // Deck grating, sail in console metal, brass plate with the hull number
  float inDeck = step(s.deck, 0.0);
  outCol = mix(outCol, steel * (0.75 + 0.5 * step(0.5, fract(q.x * 60.0))), inDeck);
  float inSail = step(s.sail, 0.0);
  vec3 sailCol = vec3(0.20, 0.215, 0.195) * (0.80 + 0.40 * smoothstep(0.23, 0.50, q.y)) * (0.88 + 0.24 * hash(floor(q * 40.0)));
  sailCol *= 1.0 - 0.35 * smoothstep(0.004, 0.0, abs(q.y - 0.255));
  outCol = mix(outCol, sailCol, inSail);
  float plate = sdBox(q - vec2(0.045, 0.335), vec2(0.13, 0.068), 0.008);
  outCol = mix(outCol, brass * 0.95, step(plate, 0.0) * inSail);
  vec2 d0 = q - vec2(-0.010, 0.335);
  vec2 d9 = q - vec2(0.100, 0.335);
  float zero = abs(sdBox(d0, vec2(0.034, 0.050), 0.018)) - 0.011;
  float nine = min(abs(sdBox(d9 - vec2(0.0, 0.018), vec2(0.034, 0.032), 0.016)) - 0.011,
                   sdBox(d9 - vec2(0.023, -0.016), vec2(0.011, 0.034), 0.0));
  outCol = mix(outCol, vec3(0.09, 0.055, 0.02), step(min(zero, nine), 0.0) * step(plate, 0.0) * inSail);

  float inSteel = step(min(s.steel, s.lamps), 0.0) * (1.0 - inSail);
  outCol = mix(outCol, steel * 0.85, inSteel);
  float lens = step(abs(q.x + 0.958), 0.012) * step(s.lamps, 0.0);
  outCol = mix(outCol, vec3(0.30, 0.42, 0.42), lens);

  float thinMask = smoothstep(px, -px, thin) * (1.0 - step(body, 0.0));
  float armMask = smoothstep(px, -px, s.arm) * thinMask;
  float jointMask = smoothstep(px, -px, s.joints) * thinMask;
  float headMask = step(abs(q.x + 0.075), 0.026) * step(abs(q.y - 0.725), 0.02);
  outCol = mix(outCol, vec3(0.24, 0.26, 0.25), thinMask);
  outCol = mix(outCol, vec3(0.50, 0.53, 0.51), armMask);
  outCol = mix(outCol, brass, max(jointMask, headMask * thinMask));
  col = outCol;

  // ---- Lighting
  float amb = mix(1.0, 0.30, dark);
  col *= amb;
  // Rim light on every upward-facing edge: pink nebula when surfaced, faint teal down-light below
  float upOpen = step(0.0, subUnion(subParts(q + vec2(0.0, 0.032))));
  vec3 rimCol = mix(vec3(1.00, 0.48, 0.84) * 0.85, vec3(0.22, 0.70, 0.68) * 0.85, under);
  col += rimCol * upOpen * mix(1.0, 0.40, dark);
  col += mix(vec3(0.45, 0.22, 0.42), vec3(0.10, 0.30, 0.32), under) * inHull
         * smoothstep(0.06, 0.0, abs(n - 0.62)) * 0.22 * amb;

  // ---- Emissive: green sail lamp always on; the rest comes on with the dive
  col += vec3(0.55, 1.00, 0.70) * smoothstep(0.034, 0.012, length(q - lampP)) * 1.5;
  col += vec3(1.00, 0.25, 0.30) * smoothstep(0.020, 0.006, length(q - redP)) * (0.4 + 0.8 * lit);
  col += vec3(1.00, 0.70, 0.30) * smoothstep(0.022, 0.008, length(q - sternP)) * lit * 1.3;
  col += vec3(0.60, 1.00, 0.95) * port * inHull * (0.08 + 1.25 * lit);
  col += vec3(0.85, 1.00, 0.97) * lens * (0.25 + 1.1 * lit);
  col += vec3(1.00, 0.60, 0.90) * smoothstep(0.012, 0.003, length(q - strobeP)) * strobe * 1.5;
  return vec4(col, cover);
}

vec2 toLocal(vec2 d, float pitch, float hl) {
  float cs = cos(pitch);
  float sn = sin(pitch);
  return vec2(d.x * cs + d.y * sn, -d.x * sn + d.y * cs) / hl;   // pitch > 0 => bow down
}

// ---------------------------------------------------------------- UNDERWATER (dive cinematic)
// ---------------------------------------------------------------- ABYSSAL FAUNA
// Each creature drifts up past the camera inside its own depth window; the deeper, the worse.
float win(float u, float c, float w) {
  return smoothstep(c - w, c - w * 0.45, u) * (1.0 - smoothstep(c + w * 0.45, c + w, u));
}

vec3 jelly(vec3 col, vec2 p, vec2 c, float r, vec3 tint, float t, float a) {
  vec2 q = p - c;
  if (a <= 0.0 || abs(q.x) > r * 2.4 || q.y > r * 1.3 || q.y < -r * 5.5) return col;
  float pulse = 1.0 + 0.10 * sin(t * 2.6);
  vec2 bq = q / vec2(r * pulse, r * 0.85 / pulse);
  float bell = step(length(bq), 1.0) * step(-0.25, bq.y);
  float edge = smoothstep(0.70, 1.0, length(bq)) * bell;
  float ten = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float xo = (fi - 2.0) * r * 0.38;
    float wav = sin(q.y / r * 2.2 + t * 2.0 + fi * 1.7) * r * 0.22 * (-q.y / r);
    float L = r * (3.4 + fi * 0.35);
    ten += smoothstep(r * 0.09, 0.0, abs(q.x - xo - wav)) * step(q.y, -0.15 * r) * step(-L, q.y) * (1.0 + q.y / L);
  }
  col += tint * (bell * 0.16 + edge * 0.60 + ten * 0.40) * a;
  col += tint * exp(-length(q / vec2(r * 1.7, r * 1.3)) * 2.4) * 0.07 * a;
  return col;
}

// ---- Pixel-art sprite helpers: snap to a coarse sprite grid, banded shading with 2x2 Bayer dither
float bayer2(vec2 c) {
  vec2 m = mod(c, 2.0);
  return mix(mix(0.0, 0.5, m.x), mix(0.75, 0.25, m.x), m.y);
}
float lvl(float v, vec2 cell) { return clamp(floor(v * 3.0 + bayer2(cell)) / 3.0, 0.0, 1.0); }
vec3 ramp3(vec3 a, vec3 b, vec3 c, float v) { return v < 0.5 ? mix(a, b, v * 2.0) : mix(b, c, v * 2.0 - 1.0); }

// Anglerfish sprite: a lure in the dark, then the fangs
vec3 angler(vec3 col, vec2 p, vec2 c, float s, float t, float a) {
  vec2 q0 = (p - c) / s;                                       // faces left (-x)
  if (a <= 0.0 || abs(q0.x) > 2.4 || abs(q0.y) > 1.9) return col;
  float N = 13.0;
  float e = 1.0 / N;
  vec2 cell = floor(q0 * N);
  vec2 q = (cell + 0.5) * e;
  float fr = floor(t * 5.0);                                   // sprite animation frames
  vec2 lure = vec2(-1.32, 0.66 + floor(sin(fr * 0.35) * 1.5 + 0.5) * e);
  float dl = length(q - lure);
  float lit = exp(-dl * 1.1);

  float body = length(q / vec2(1.0, 0.76)) - 1.0;
  body = min(body, max(abs(q.y) - (q.x - 0.80) * 0.85, max(0.80 - q.x, q.x - 1.70)));          // tail
  float spines = max(q.y - 0.70 - 0.30 * (1.0 - 2.0 * abs(fract(q.x * 3.2) - 0.5)),
                     max(0.50 - q.y, max(q.x - 0.65, -0.45 - q.x)));                            // dorsal spines
  float fin = max(length((q - vec2(0.25, -0.62)) / vec2(0.32, 0.22)) - 1.0, q.y + 0.55);        // pectoral fin
  float jaw = length((q - vec2(-0.55, -0.40)) / vec2(0.62, 0.30)) - 1.0;                    // jutting underbite
  body = min(body, jaw);
  float sil = min(min(body, spines), fin);
  float inS = step(sil, 0.0);
  float rim = step(0.0, sil) * step(sil, e * 1.1);

  float gape = floor((0.46 + 0.14 * sin(fr * 0.16)) * 12.0) / 12.0;
  vec2 mq = q + vec2(-0.05, 0.20);
  float ang = atan(mq.y, -mq.x);
  float rr = length(mq);
  float maw = step(abs(ang), gape) * step(mq.x, 0.05) * step(body, 0.0);
  float ci = cell.x;
  float fang = (1.0 + step(0.45, hash(vec2(ci, 3.0))) + step(0.85, hash(vec2(ci, 5.0)))) * e * step(0.5, mod(ci, 2.0));
  float tooth = maw * step(rr * (gape - abs(ang)), fang) * step(0.22, rr);

  vec2 nrm = normalize(q / vec2(1.0, 0.76) + 0.0001);
  float lam = clamp(dot(nrm, normalize(lure - q)), 0.0, 1.0);
  float v = lvl(0.08 + lam * lit * 1.15, cell);
  vec3 bodyCol = ramp3(vec3(0.045, 0.030, 0.075), vec3(0.16, 0.11, 0.24), vec3(0.40, 0.55, 0.50), v);
  bodyCol += vec3(0.10, 0.20, 0.17) * step(0.93, hash(cell + 2.0)) * lit;                       // freckles

  col = mix(col, bodyCol, inS * a);
  col = mix(col, vec3(0.0), maw * a);
  col = mix(col, vec3(0.45, 0.10, 0.18), maw * step(rr * (gape - abs(ang)), e * 0.9) * (1.0 - tooth) * a);
  col = mix(col, mix(vec3(0.50, 0.50, 0.42), vec3(0.96, 0.94, 0.80), step(0.45, lit)), tooth * a);
  vec2 dv = abs(cell - floor(vec2(-0.45, 0.30) * N));
  col = mix(col, vec3(0.88, 0.92, 0.62), step(max(dv.x, dv.y), 1.0) * a);                         // 3x3 eye
  col = mix(col, vec3(0.05, 0.0, 0.0), step(max(dv.x, dv.y), 0.0) * a);
  col = mix(col, vec3(0.25, 0.85, 0.72) * (0.30 + 0.95 * lit), rim * a);

  float st = min(sdSeg(q, vec2(-0.35, 0.66), vec2(-0.95, 1.02)), sdSeg(q, vec2(-0.95, 1.02), lure));
  col = mix(col, vec3(0.22, 0.42, 0.36) * (0.5 + lit), step(st, e * 0.6) * (1.0 - inS) * a);
  col = mix(col, vec3(0.40, 0.95, 0.65), step(dl, e * 2.3) * a);
  col = mix(col, vec3(0.92, 1.00, 0.80), step(dl, e * 1.2) * a);
  col += vec3(0.30, 1.00, 0.65) * floor(exp(-dl * 2.4) * 4.0) / 4.0 * 0.30 * a * (1.0 - inS);
  return col;
}

// Gulper eel sprite: unhinged jaw, needle teeth, travelling photophores, red tail lure
vec3 eel(vec3 col, vec2 p, vec2 c, float s, float t, float a) {
  vec2 q0 = (p - c) / s;                                       // head at x = 0, tail towards +x
  if (a <= 0.0 || q0.x < -1.4 || q0.x > 7.2 || abs(q0.y) > 1.9) return col;
  float N = 9.0;
  float e = 1.0 / N;
  vec2 cell = floor(q0 * N);
  vec2 q = (cell + 0.5) * e;
  float fr = floor(t * 6.0) / 6.0;
  float y0 = sin(q.x * 1.5 - fr * 1.8) * 0.40 * smoothstep(0.2, 2.2, q.x);
  float th = mix(0.32, 0.07, clamp(q.x / 6.5, 0.0, 1.0));
  float bodyD = max(abs(q.y - y0) - th, max(-q.x - 0.1, q.x - 6.5));
  float gape = 0.55 + 0.25 * sin(fr * 0.9);
  float jawU = sdSeg(q, vec2(0.35, 0.14), vec2(-1.05, 0.25 + gape)) - 0.10;
  float jawL = sdSeg(q, vec2(0.35, -0.14), vec2(-1.05, -0.25 - gape)) - 0.10;
  float pouch = step(q.x, 0.35) * step(-1.0, q.x) * step(abs(q.y), (0.35 - q.x) / 1.4 * (0.25 + gape) + 0.12);
  float sil = min(bodyD, min(jawU, jawL));
  float inS = step(sil, 0.0);
  float rim = step(0.0, sil) * step(sil, e * 1.1) * (1.0 - pouch);

  float across = clamp((q.y - y0) / th, -1.0, 1.0);
  float v = lvl(0.30 + 0.45 * across, cell);
  vec3 bodyCol = ramp3(vec3(0.025, 0.015, 0.040), vec3(0.10, 0.055, 0.14), vec3(0.28, 0.15, 0.33), v);
  col = mix(col, mix(vec3(0.010, 0.004, 0.018), vec3(0.06, 0.02, 0.07), step(0.5, bayer2(cell))), pouch * (1.0 - inS) * a);
  col = mix(col, bodyCol, inS * a);
  float needles = pouch * (1.0 - inS) * step(min(jawU, jawL), e * 1.6) * step(0.5, mod(cell.x, 2.0));
  col = mix(col, vec3(0.92, 0.90, 0.80), needles * a);
  col = mix(col, vec3(0.80, 0.38, 0.95) * 0.85, rim * a);
  float dots = step(abs(q.y - y0), e * 0.6) * step(mod(cell.x, 3.0), 0.0) * step(0.6, q.x) * step(q.x, 6.2);
  float wave = step(0.2, sin(q.x * 2.2 - floor(t * 8.0) * 0.5));
  col = mix(col, mix(vec3(0.45, 0.12, 0.35), vec3(1.00, 0.55, 0.90), wave), dots * a);
  vec2 tip = vec2(6.5, sin(6.5 * 1.5 - fr * 1.8) * 0.40);
  float dt = length(q - tip);
  col = mix(col, vec3(1.0, 0.35, 0.40), step(dt, e * 1.3) * a);
  col += vec3(1.0, 0.15, 0.30) * floor(exp(-dt * 3.0) * 3.0) / 3.0 * 0.35 * a * (0.6 + 0.4 * step(0.5, fract(t * 1.5)));
  vec2 ev = abs(cell - floor(vec2(0.10, 0.18) * N));
  col = mix(col, vec3(0.95, 0.88, 0.55), step(max(ev.x, ev.y), 0.0) * a);
  return col;
}

vec3 tentacle(vec3 col, vec2 p, vec2 base, float len, float side, float w, float t, float ph, float a) {
  vec2 q = p - base;
  if (a <= 0.0 || q.y < -0.02 || q.y > len * 1.05 || abs(q.x) > len * 0.9) return col;
  float k = clamp(q.y / len, 0.0, 1.0);
  float x0 = side * (sin(k * 3.6 + t * 0.7 + ph) * 0.10 * k + k * k * k * 0.26) * len;
  float th = mix(w, w * 0.07, k);
  float d = max(abs(q.x - x0) - th, q.y - len);
  if (d > 0.03) return col;
  float body = step(d, 0.0);
  float across = (q.x - x0) / th;
  float shade = 0.35 + 0.65 * (1.0 - across * across);
  float sp = max(th * 1.5, 0.008);
  vec2 sv = vec2(q.x - (x0 - side * th * 0.45), (fract(q.y / sp) - 0.5) * sp);
  float suck = smoothstep(th * 0.36, th * 0.18, length(sv)) * body;
  col = mix(col, vec3(0.055, 0.030, 0.065) * shade, body * a);
  col = mix(col, vec3(0.22, 0.15, 0.20) * shade, suck * a * 0.9);
  col += vec3(0.22, 0.55, 0.52) * smoothstep(th * 0.35 + 0.002, 0.0, abs(d)) * 0.35 * a;
  return col;
}

// The thing that sleeps in the trench: a boss-sized sprite with dozens of pixel eyes
vec3 elder(vec3 col, vec2 p, vec2 c, float s, float t, float a, float eyesOpen, float bigEye) {
  vec2 q0 = (p - c) / s;
  if (a <= 0.0 || abs(q0.x) > 1.9 || q0.y > 1.4 || q0.y < -2.5) return col;
  float N = 30.0;
  float e = 1.0 / N;
  vec2 cell = floor(q0 * N);
  vec2 q = (cell + 0.5) * e;
  float fr = floor(t * 4.0) / 4.0;

  float head = length(q / vec2(1.0, 0.85)) - 1.0;
  head = min(head, sdBox(q - vec2(0.0, -0.55), vec2(0.62, 0.45), 0.35));
  head += (fbm3(q * 3.2) - 0.5) * 0.16;

  float wx = abs(q.x);
  float wtop = 0.30 + (wx - 0.75) * 0.95 + e * floor(sin(fr * 0.4) * 2.0);
  float wbot = wtop - 1.05 + 0.22 * abs(sin((wx - 0.75) * 7.5));
  float wing = max(max(q.y - wtop, wbot - q.y), max(0.75 - wx, wx - 1.75));

  float beard = 1.0;
  float bAcross = 0.0;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float L = 1.0 + 0.45 * hash(vec2(fi, 9.0));
    float k = clamp((-0.80 - q.y) / L, 0.0, 1.0);
    float x0 = (fi - 3.0) * 0.17 * (1.0 + k * 0.7) + sin(k * 5.0 + fr * 0.6 + fi * 1.3) * 0.12 * k;
    float th = mix(0.10, 0.02, k);
    float d = max(abs(q.x - x0) - th, max(q.y + 0.70, -0.80 - L - q.y));
    if (d < beard) { beard = d; bAcross = (q.x - x0) / th; }
  }

  // Wings: dark membrane with lighter ribs, 1px outline
  float inW = step(wing, 0.0);
  float rib = step(abs(fract(atan(q.y - 0.35, wx - 0.70) * 2.2) - 0.5), 0.10);
  vec3 wingCol = mix(vec3(0.014, 0.018, 0.026), vec3(0.06, 0.09, 0.075), rib);
  col = mix(col, wingCol, inW * a);
  col = mix(col, vec3(0.20, 0.36, 0.24), step(0.0, wing) * step(wing, e * 1.1) * a);

  float body = min(head, beard);
  float inB = step(body, 0.0);
  float inH = step(head, 0.0);
  vec2 nrm = normalize(q / vec2(1.0, 0.85) + 0.0001);
  float lam = clamp(dot(nrm, normalize(vec2(0.45, -1.0))), 0.0, 1.0);        // up-light from the sub's floods
  float vH = lvl(0.10 + 0.55 * lam + 0.20 * fbm3(q * 6.0), cell);
  float vB = lvl(0.15 + 0.55 * (1.0 - bAcross * bAcross), cell);
  vec3 lo = vec3(0.016, 0.024, 0.026);
  vec3 mid = vec3(0.060, 0.100, 0.085);
  vec3 hi = vec3(0.17, 0.27, 0.19);
  vec3 skin = ramp3(lo, mid, hi, mix(vB, vH, inH));
  float wrinkle = step(0.88, sin(q.y * 16.0 + fbm3(q * 4.0) * 6.0)) * inH;
  skin = mix(skin, lo, wrinkle);
  float sucker = (1.0 - inH) * step(0.45, mod(cell.y, 3.0)) * step(abs(bAcross + 0.4), 0.30);
  skin = mix(skin, vec3(0.20, 0.24, 0.18), sucker);
  col = mix(col, skin, inB * a);
  col = mix(col, vec3(0.32, 0.62, 0.36), step(0.0, body) * step(body, e * 1.1) * a);

  // Dozens of 5x3 pixel eyes, opening (and blinking) as you sink
  vec2 eid = floor(cell / 9.0);
  vec2 lc = cell - eid * 9.0 - vec2(1.0, 4.0) - floor(vec2(hash(eid + 1.3), hash(eid + 7.1)) * 2.0);
  float rnd = hash(eid + 3.9);
  vec2 ecen = (eid * 9.0 + 4.5) * e;
  float zone = step(head, -0.08) * step(-0.35, q.y) * step(0.60, length((ecen - vec2(0.0, 0.18)) / vec2(1.0, 1.8)));
  float open = step(rnd, eyesOpen) * zone;
  float lid = step(0.07, fract(t * (0.06 + rnd * 0.09) + rnd));
  float rowMid = step(abs(lc.y), 0.0) * step(0.0, lc.x) * step(lc.x, 6.0);
  float rowOut = step(abs(lc.y), 1.0) * step(1.0, lc.x) * step(lc.x, 5.0) * lid;
  float eye = max(rowMid, rowOut) * open;
  vec3 eyeCol = mix(vec3(0.98, 0.84, 0.28), vec3(1.0, 0.30, 0.20), step(0.55, rnd));
  col = mix(col, mix(vec3(0.35, 0.05, 0.03), eyeCol, lid), eye * a);
  col = mix(col, vec3(0.20, 0.0, 0.0), eye * lid * step(abs(lc.x - 3.0), 0.0) * a);
  col = mix(col, vec3(1.0, 0.98, 0.85), eye * lid * step(abs(lc.x - 2.0), 0.0) * step(0.5, lc.y) * a);
  float halo = step(abs(lc.y), 2.0) * step(-1.0, lc.x) * step(lc.x, 7.0) * (1.0 - eye) * open * lid;
  col += eyeCol * halo * 0.10 * a;

  // ...and the great eye in the middle, which only opens at the very bottom
  vec2 bc = cell - floor(vec2(0.0, 0.18) * N);
  float ry = floor(5.0 * bigEye + 0.5);
  float big = step(length(vec2(bc.x / 11.0, bc.y / max(ry, 0.5))), 1.0) * step(0.5, ry);
  float iris = step(length(bc), 4.2) * big;
  float vein = step(0.90, hash(cell + 11.0)) * big * (1.0 - iris);
  col = mix(col, vec3(0.90, 0.80, 0.42), big * a);
  col = mix(col, vec3(0.70, 0.10, 0.08), vein * a);
  col = mix(col, vec3(0.88, 0.14, 0.08), iris * a);
  col = mix(col, vec3(1.0, 0.55, 0.30), iris * step(length(bc - vec2(-2.0, 2.0)), 1.0) * a);
  col = mix(col, vec3(0.0), big * step(abs(bc.x), 0.0) * step(abs(bc.y), 3.0) * a);
  float lidLine = step(abs(length(vec2(bc.x / 12.0, bc.y / max(ry + 1.0, 1.0))) - 1.0), 0.09) * step(0.5, ry);
  col = mix(col, vec3(0.02, 0.03, 0.03), lidLine * a);
  col += vec3(1.0, 0.40, 0.18) * floor(exp(-length(bc / vec2(18.0, 10.0)) * 2.0) * 3.0) / 3.0 * bigEye * 0.22 * a;
  return col;
}

vec3 fauna(vec3 col, vec2 p, float aspect, float u, float t) {
  float wide = step(0.6, uSubX);
  if (u > 0.15 && u < 0.48) {                                   // 1 · jellyfish
    col = jelly(col, p, vec2(aspect * 0.86, 0.5 + (u - 0.27) * 6.0 + sin(t * 0.5) * 0.02), 0.050, vec3(1.0, 0.45, 0.85), t, win(u, 0.27, 0.12));
    col = jelly(col, p, vec2(aspect * 0.16, 0.5 + (u - 0.31) * 6.0 + sin(t * 0.4 + 2.0) * 0.02), 0.038, vec3(0.35, 1.0, 0.90), t + 1.3, win(u, 0.31, 0.12));
    col = jelly(col, p, vec2(aspect * 0.60, 0.5 + (u - 0.36) * 6.0 + sin(t * 0.45 + 4.0) * 0.02), 0.062, vec3(0.75, 0.55, 1.0), t + 2.6, win(u, 0.36, 0.12));
  }
  if (u > 0.32 && u < 0.61)                                     // 2 · anglerfish
    col = angler(col, p, vec2(aspect * mix(0.30, 0.44, wide) + sin(t * 0.3) * 0.02, 0.5 + (u - 0.46) * 6.0), 0.12, t, win(u, 0.46, 0.14));
  if (u > 0.43 && u < 0.72)                                     // 3 · gulper eel
    col = eel(col, p, vec2(aspect * 0.20 + sin(t * 0.25) * 0.03, 0.5 + (u - 0.57) * 6.0), 0.075, t, win(u, 0.57, 0.14));
  if (u > 0.55 && u < 0.87) {                                   // 4 · colossal tentacles
    float a = win(u, 0.70, 0.16);
    float by = -0.25 + (u - 0.70) * 5.0;
    col = tentacle(col, p, vec2(aspect * 0.04, by), 0.85, 1.0, 0.07, t, 0.0, a);
    col = tentacle(col, p, vec2(aspect * 0.98, by - 0.10), 0.95, -1.0, 0.08, t, 2.1, a);
    col = tentacle(col, p, vec2(aspect * 0.50, by - 0.25), 0.60, 1.0, 0.05, t, 4.0, a * 0.8);
  }
  if (u > 0.74) {                                               // 5 · the thing that sleeps in the trench
    float a = smoothstep(0.74, 0.92, u);
    vec2 c = vec2(aspect * mix(0.5, 0.36, wide), mix(1.85, 0.74, smoothstep(0.74, 0.95, u)));
    col = elder(col, p, c, 0.36, t, a, smoothstep(0.80, 0.99, u) * 0.85, smoothstep(0.965, 1.0, u));
  }
  return col;
}

float particles(vec2 p, float scale, float thresh) {
  vec2 g = p * scale;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5 - (vec2(hash(id + 1.7), hash(id + 9.1)) - 0.5) * 0.7;
  return smoothstep(0.11, 0.0, length(f)) * step(thresh, hash(id + 4.3));
}

vec3 underwater(vec2 p, float aspect, float T) {
  float t = uTime;
  float u = clamp((T - 2.0) / 4.2, 0.0, 1.0);          // descent progress once the camera is under
  float dark = smoothstep(0.15, 1.0, u);
  float uc = min(u, 0.84);
  float camY = uc * uc * 5.0 + uc * 0.8;                  // camera travel (screen heights) for parallax

  // Water column: teal near the surface -> indigo -> abyssal black
  vec3 shallow = mix(vec3(0.014, 0.095, 0.125), vec3(0.035, 0.215, 0.240), smoothstep(0.15, 1.10, p.y));
  vec3 midw = mix(vec3(0.016, 0.026, 0.078), vec3(0.034, 0.058, 0.135), p.y);
  vec3 abyss = vec3(0.005, 0.005, 0.014);
  vec3 col = mix(shallow, midw, smoothstep(0.0, 0.42, u));
  col = mix(col, abyss, smoothstep(0.34, 0.98, u));

  // The surface seen from below (moves up and out of view as we sink)
  float surfY = 0.90 + camY * 1.4;
  float sheet = smoothstep(surfY - 0.30, surfY - 0.02, p.y);
  float caust = ridge(vec2(p.x * 7.0 + t * 0.35, p.y * 16.0 - t * 0.8)) * ridge(vec2(p.x * 13.0 - t * 0.2, p.y * 9.0));
  col += (vec3(0.22, 0.52, 0.56) + vec3(0.30, 0.10, 0.30) * 0.6) * sheet * (0.35 + 1.3 * caust);

  // God rays fading with depth
  float ray = pow(noise(vec2(p.x * 5.5 - p.y * 1.4, t * 0.22)), 2.3) * smoothstep(0.05, 1.0, p.y);
  col += vec3(0.20, 0.50, 0.52) * ray * 0.85 * (1.0 - smoothstep(0.0, 0.45, u));

  // Submarine: slips in from the top, bow down, then the camera follows it into the dark
  float hl = min(0.26, aspect * 0.17);
  float enter = smoothstep(0.0, 0.30, u);
  // Last stretch of the page: the seabed rises into view and the sub settles on its skids
  float land = smoothstep(0.80, 1.0, u);
  float touch = smoothstep(0.90, 1.0, u);
  float floorY = mix(-0.40, 0.20, land);
  vec2 pos = vec2(aspect * (uSubX + 0.03 * (1.0 - enter)), mix(1.02, 0.50, enter) + sin(t * 0.6) * 0.006 * (1.0 - touch));
  pos.y = mix(pos.y, floorY + 0.300 * hl, touch);
  float pitch = mix(mix(0.26, 0.11, smoothstep(0.25, 1.0, u)), 0.0, smoothstep(0.82, 1.0, u));
  vec2 q = toLocal(p - pos, pitch, hl);
  float px = 0.7 / uRes.y / hl;

  col = fauna(col, p, aspect, u, t);

  // ---- Seabed (sediment, distant rock pyramids, a treasure echo in the floodlight pool)
  vec3 tre = vec3(0.0);
  float treMask = 0.0;
  vec3 treCol = vec3(0.0);
  if (land > 0.0) {
    float ty = floorY + (0.022 * sin(p.x * 3.1 + 1.3) + 0.06 * (fbm3(vec2(p.x * 2.6, 1.7)) - 0.5))
                        * smoothstep(0.05, 0.40, abs(p.x - pos.x));
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float rx = aspect * (0.10 + fk * 0.44);
      float rh = 0.30 - fk * 0.07 + 0.05 * hash(vec2(fk, 5.0));
      float inRock = step(p.y, floorY + rh - abs(p.x - rx) * 0.85) * step(ty - 0.02, p.y);
      col = mix(col, vec3(0.020, 0.024, 0.045) + 0.012 * noise(p * 40.0), inRock * land * 0.92);
    }
    if (p.y < ty) {
      float below = ty - p.y;
      vec2 cell = floor(vec2(p.x * 26.0, (p.y - floorY) * 40.0));
      float chk = mod(cell.x + cell.y, 2.0);
      vec3 g = vec3(0.034, 0.042, 0.060) * (0.75 + 0.25 * chk) * (0.8 + 0.4 * noise(p * vec2(30.0, 60.0)));
      g *= exp(-below * 3.2);
      g += vec3(0.06, 0.09, 0.11) * smoothstep(0.012, 0.0, below);              // sediment surface line
      vec2 pc = vec2(pos.x - hl * 1.75, ty);
      vec2 pd = (p - pc) / vec2(max(hl * 1.7, 0.17), 0.10);
      g += vec3(0.40, 0.82, 0.78) * exp(-dot(pd, pd)) * land * 1.35;                      // floodlight pool
      col = g;
    }
    // Treasure echo resting in the pool: gold chest + cyan core + yellow beacon
    float ccx = pos.x - hl * 1.70;
    float tyc = floorY + (0.022 * sin(ccx * 3.1 + 1.3) + 0.06 * (fbm3(vec2(ccx * 2.6, 1.7)) - 0.5))
                        * smoothstep(0.05, 0.40, abs(ccx - pos.x));
    vec2 cc = vec2(ccx, tyc + 0.010);
    float chest = sdBox(p - cc, vec2(0.030, 0.016), 0.003);
    treMask = step(chest, 0.0) * land;
    treCol = vec3(0.95, 0.68, 0.18) * (0.75 + 0.45 * step(cc.y + 0.004, p.y));
    tre += vec3(0.33, 1.00, 0.93) * exp(-length(p - cc - vec2(0.0, 0.028)) * 60.0) * land * (0.8 + 0.3 * sin(t * 3.0));
    tre += vec3(1.00, 0.80, 0.20) * exp(-length(p - cc - vec2(0.0, 0.065)) * 140.0) * land * step(0.5, fract(t * 0.9)) * 1.4;
  }

  // Something reaching out of the sediment for the treasure
  if (land > 0.3) col = tentacle(col, p, vec2(pos.x - hl * 2.7, floorY - 0.04), 0.30 * smoothstep(0.3, 1.0, land), 1.0, 0.032, t, 1.0, land);

  // Forward floodlight cone (drawn behind the hull)
  vec2 fd = q - vec2(-0.99, -0.015);
  float cone = smoothstep(0.34, 0.0, abs(atan(fd.y, -fd.x) + 0.06)) * exp(-length(fd) * 1.35) * step(0.0, -fd.x);
  cone *= smoothstep(0.08, 0.5, u);
  col += vec3(0.42, 0.90, 0.84) * cone * (0.34 + 0.5 * noise(p * 26.0 + vec2(0.0, -camY * 9.0)));

  vec3 glow;
  vec4 sub = submarine(q, px, 1.0, dark, 11.0, glow);
  col = mix(col, sub.rgb, sub.a);
  col += glow * (0.75 + 0.5 * dark);

  // Ballast bubbles streaming up from the casing and trailing behind
  float vent = 1.0 - smoothstep(0.25, 0.70, u);
  vec2 bl = q;
  float above = (p.y - pos.y) / hl;
  float column = smoothstep(1.05, 0.6, abs(bl.x)) * smoothstep(0.10, 0.20, bl.y) * smoothstep(2.6, 0.3, above);
  vec2 bp = vec2(p.x + sin(p.y * 30.0 + t * 3.0) * 0.004, p.y - t * 0.42);
  float bub = particles(bp, 46.0, 0.62) + particles(bp + 3.3, 82.0, 0.70) * 0.7;
  col += vec3(0.70, 0.95, 0.96) * bub * column * vent * 0.9;

  // Marine snow rushing upward as we descend (three parallax layers)
  float snow = 0.0;
  snow += particles(vec2(p.x + camY * 0.10, p.y - camY * 1.00), 22.0, 0.80);
  snow += particles(vec2(p.x + camY * 0.06, p.y - camY * 0.60) + 7.7, 38.0, 0.84) * 0.7;
  snow += particles(vec2(p.x + camY * 0.03, p.y - camY * 0.35) + 2.1, 64.0, 0.88) * 0.5;
  col += vec3(0.55, 0.62, 0.80) * snow * (0.16 + 0.34 * smoothstep(0.1, 0.6, u)) * (1.0 + 4.0 * cone);

  // Silt kicked up where the skids touch down
  vec2 sd = (p - vec2(pos.x, floorY)) / vec2(hl * 1.25, 0.075);
  float silt = exp(-dot(sd, sd)) * smoothstep(0.35, 0.8, fbm3(vec2(p.x * 9.0 - t * 0.25, p.y * 14.0)));
  col = mix(col, vec3(0.16, 0.20, 0.22), silt * touch * 0.55);

  // The deeper, the eerier: colour drains, bioluminescent specks, and something watching from the dark
  float dread = smoothstep(0.40, 1.0, u);
  float lum = dot(col, vec3(0.30, 0.55, 0.15));
  col = mix(col, lum * vec3(0.75, 0.92, 1.10), dread * 0.40);
  float bio = particles(vec2(p.x + sin(t * 0.2 + p.y * 3.0) * 0.01, p.y + t * 0.012), 28.0, 0.975);
  col += mix(vec3(0.25, 1.0, 0.85), vec3(1.0, 0.40, 0.85), step(0.5, hash(floor(p * 28.0) + 2.0)))
         * bio * dread * (0.35 + 0.65 * abs(sin(t * 1.3 + p.x * 40.0))) * 0.7;
  vec2 ec = vec2(aspect * min(0.92, uSubX + 0.20) + sin(t * 0.07) * 0.04, 0.80 + sin(t * 0.11) * 0.02);
  float lidOpen = step(0.10, fract(t * 0.12 + 0.3));
  vec2 e1 = (p - ec - vec2(-0.030, 0.0)) * vec2(1.0, 2.4);
  vec2 e2 = (p - ec - vec2(0.030, 0.0)) * vec2(1.0, 2.4);
  float eyes = exp(-length(e1) * 140.0) + exp(-length(e2) * 140.0);
  col += vec3(1.00, 0.22, 0.14) * eyes * lidOpen * smoothstep(0.62, 0.95, u) * 1.2;
  col = mix(col, treCol, treMask);
  col += tre;

  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = uTime;
  float T = uDive;
  float diving = step(0.0, T);

  // Dive timeline
  float blow = diving * smoothstep(0.0, 0.35, T) * (1.0 - smoothstep(1.7, 2.5, T));   // ballast vents
  float sink = diving * smoothstep(0.25, 2.1, T);                                     // hull going under
  float rise = diving * smoothstep(1.1, 2.9, T) * 0.22;                               // camera lowering
  float wipe = mix(-0.30, 1.32, smoothstep(1.55, 2.95, T));                           // waterline over lens

  float hl = 0.235 * uSubScale * 0.80;
  float horizon = 0.44 + rise;

  // Wavy waterline of the open sea
  float wl = horizon + (fbm3(vec2(p.x * 3.2 - t * 0.16, t * 0.12)) - 0.5) * 0.020
                     + sin(p.x * 5.0 + t * 0.7) * 0.0035;

  // Waterline washing up over the camera lens
  float lens = wipe + 0.020 * sin(p.x * 9.0 + t * 5.0) + 0.05 * (fbm3(vec2(p.x * 4.0, t * 1.3)) - 0.5);

  vec3 col;
  if (diving > 0.5 && p.y < lens) {
    float near = smoothstep(0.30, 0.0, lens - p.y);
    vec2 pu = p + vec2(sin(p.y * 46.0 + t * 7.0) * 0.005 * near, 0.0);
    col = underwater(pu, aspect, T);
    float band = exp(-(lens - p.y) * 24.0);
    col = mix(col, vec3(0.86, 0.95, 0.97), clamp(band * (0.40 + 0.75 * noise(vec2(p.x * 42.0, p.y * 42.0 - t * 7.0))), 0.0, 0.9));
  } else if (p.y > wl) {
    col = sky(p - vec2(0.0, rise), aspect);

    float bob = sin(t * 0.55) * 0.0045 * uSubScale;
    float pitch = sin(t * 0.38 + 1.0) * 0.016 + sink * 0.115;
    vec2 subPos = vec2(aspect * uSubX, horizon + 0.004 * uSubScale + bob - sink * 0.86 * hl);
    vec2 q = toLocal(p - subPos, pitch, hl);
    vec3 glow;
    vec4 sub = submarine(q, 0.7 / uRes.y / hl, sink, 0.0, 1.6 + 9.0 * sink, glow);
    col = mix(col, sub.rgb, sub.a);
    col += glow * (1.0 - sink * 0.6);

    // --- Water interaction (unrotated hull space, y measured from the waterline)
    vec2 ql = vec2(p.x - aspect * uSubX, p.y - wl) / hl;
    float inX = smoothstep(1.16, 0.88, abs(ql.x));

    // Idle spray bursting over the hull (two slow, offset pulses)
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      float ph = t * 0.21 + fi * 0.5;
      float env = pow(max(sin(ph * 6.2831853), 0.0), 3.0) * (1.0 - sink);
      float cx = mix(-0.66, 0.40, fract(floor(ph) * 0.618 + fi * 0.37));
      vec2 bq = ql - vec2(cx, 0.0);
      float puff = fbm(vec2(bq.x * 3.8 + fi * 9.0, bq.y * 5.2 - t * 1.6));
      float shape = exp(-bq.x * bq.x * 7.0) * smoothstep(0.38 * env + 0.02, 0.0, bq.y);
      col = mix(col, vec3(0.93, 0.95, 1.0), clamp(shape * smoothstep(0.38, 0.70, puff) * env * 1.5, 0.0, 0.92));
    }

    // Ballast blow: tall vent plumes all along the casing when the dive starts
    if (blow > 0.0) {
      for (int j = 0; j < 6; j++) {
        float fj = float(j);
        float jx = -0.78 + fj * 0.30 + 0.05 * sin(fj * 7.0);
        float dxj = ql.x - jx;
        float hgt = blow * (0.55 + 0.30 * sin(t * 9.0 + fj * 2.3)) * (0.75 + 0.25 * hash(vec2(fj, 3.0)));
        float plume = exp(-dxj * dxj * (22.0 + 60.0 * ql.y)) * smoothstep(hgt, 0.0, ql.y);
        float tex = fbm(vec2(dxj * 9.0 + fj * 5.0, ql.y * 7.0 - t * 4.5));
        col = mix(col, vec3(0.94, 0.97, 1.0), clamp(plume * smoothstep(0.30, 0.62, tex) * 1.5, 0.0, 0.94));
      }
      float mist = fbm(vec2(ql.x * 3.0 - t * 0.6, ql.y * 4.0 - t * 1.2));
      col = mix(col, vec3(0.80, 0.84, 0.94), inX * blow * smoothstep(0.75, 0.0, ql.y) * smoothstep(0.35, 0.8, mist) * 0.55);
    }

    // Wash streaming down the flanks + foam lip where hull meets the sea
    float wash = fbm(vec2(ql.x * 7.0, ql.y * 9.5 + t * 2.2));
    float flank = inX * smoothstep(0.10, 0.0, ql.y) * smoothstep(-0.02, 0.03, ql.y);
    col = mix(col, vec3(0.85, 0.90, 0.96), flank * smoothstep(0.46, 0.72, wash) * sub.a * 0.8);
    float lip = exp(-ql.y * 34.0) * inX * (0.45 + 0.55 * noise(vec2(p.x * 60.0 - t * 2.0, t)));
    lip *= 1.0 + 2.0 * blow;
    col = mix(col, vec3(0.90, 0.94, 1.0), clamp(lip, 0.0, 0.9));
    // Bow wave
    float bwx = (ql.x + 0.98) * 9.0;
    float bw = exp(-bwx * bwx) * smoothstep(0.11, 0.0, ql.y) * (1.0 - sink);
    col = mix(col, vec3(0.92, 0.95, 1.0), clamp(bw * (0.4 + 0.8 * wash), 0.0, 0.85));
  } else {
    float patchAmt = 0.55 + 1.6 * blow + 1.1 * sink * (1.0 - smoothstep(2.6, 3.4, T));
    col = sea(p, aspect, wl, patchAmt, hl * 1.05);
  }

  // Film finish: vignette + fine grain
  vec2 vd = uv - 0.5;
  float vig = smoothstep(0.20, 0.80, dot(vd, vd) * 1.9);
  col *= 1.0 - vig * (0.50 + 0.42 * smoothstep(2.4, 6.2, uDive));
  col += (hash(gl_FragCoord.xy + fract(t) * 91.7) - 0.5) * 0.045;

  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(0.94)), 1.0);
}
`;
