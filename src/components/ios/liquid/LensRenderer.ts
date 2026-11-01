import type { MotionFrame } from "./tabBarMotion";

const VERTEX = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 u_cssSize;
uniform vec2 u_devSize;
uniform vec2 u_margin;
uniform vec2 u_barSize;
uniform vec2 u_barT;
uniform vec2 u_barS;
uniform vec4 u_lens;
uniform float u_lensR;
uniform float u_lift;
uniform float u_itemScale;
uniform float u_bright;
uniform vec3 u_glow;
uniform float u_items[5];
uniform int u_itemCount;
uniform vec3 u_tint;
uniform sampler2D u_tex;
uniform vec2 u_texFill;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 roundBoxNormal(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  vec2 n;
  if (q.x > 0.0 && q.y > 0.0) n = normalize(q);
  else if (q.x > q.y) n = vec2(1.0, 0.0);
  else n = vec2(0.0, 1.0);
  return n * vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
}

vec2 toLocal(vec2 q) {
  vec2 c = u_barSize * 0.5;
  return c + (q - c - u_barT) / u_barS;
}

float rimAlpha(float t) {
  if (t < 0.22) return mix(0.5, 0.12, clamp(t / 0.22, 0.0, 1.0));
  if (t < 0.5) return mix(0.12, 0.03, (t - 0.22) / 0.28);
  if (t < 0.78) return mix(0.03, 0.1, (t - 0.5) / 0.28);
  return mix(0.1, 0.35, clamp((t - 0.78) / 0.22, 0.0, 1.0));
}

float barDist(vec2 l) {
  vec2 c = u_barSize * 0.5;
  return sdRoundBox(l - c, c, c.y);
}

vec4 barGlass(vec2 l, float aa, float light) {
  vec2 c = u_barSize * 0.5;
  float d = barDist(l);
  float cov = 1.0 - smoothstep(-aa, aa, d);
  vec4 col = vec4(vec3(30.0, 30.0, 32.0) / 255.0 * 0.52, 0.52);
  float ga = 0.09 * clamp(1.0 - l.y / (0.55 * u_barSize.y), 0.0, 1.0);
  col = vec4(vec3(ga), ga) + col * (1.0 - ga);
  float rim = smoothstep(-1.0 - aa, -1.0 + aa, d);
  float len = (u_barSize.x + u_barSize.y) * 0.70710678;
  float t = ((l.x - c.x) + (l.y - c.y)) * 0.70710678 / len + 0.5;
  float ra = rimAlpha(t) * rim;
  col = vec4(vec3(ra), ra) + col * (1.0 - ra);
  col = vec4(vec3(light), light) + col * (1.0 - light);
  return col * cov;
}

float glowAt(vec2 q) {
  float gr = mix(180.0, 68.0, u_bright);
  float gd = length(q - u_glow.xy) / gr;
  return u_glow.z * mix(0.07, 0.26, u_bright) / (1.0 + gd * gd);
}

float itemAlpha(vec2 l, float bias) {
  float halfSpan = u_itemCount > 1 ? 0.5 * abs(u_items[1] - u_items[0]) : u_barSize.x;
  float a = 0.0;
  for (int i = 0; i < 5; i++) {
    if (i >= u_itemCount) break;
    vec2 ic = vec2(u_items[i], u_barSize.y * 0.5);
    float w = 1.0 - smoothstep(halfSpan - 6.0, halfSpan, abs(l.x - ic.x));
    vec2 uv = clamp((ic + (l - ic) / u_itemScale) / u_barSize, 0.0, 1.0);
    a = max(a, w * texture2D(u_tex, uv * u_texFill, bias).a);
  }
  return a;
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, u_devSize.y - gl_FragCoord.y);
  vec2 cssPerDev = u_cssSize / u_devSize;
  vec2 p = frag * cssPerDev - u_margin;
  float aa = 0.75 * cssPerDev.x;
  float lift = clamp(u_lift, 0.0, 1.0);

  vec2 lp = toLocal(p);
  float barScale = min(u_barS.x, u_barS.y);
  float barCov = 1.0 - smoothstep(-aa, aa, barDist(lp) * barScale);
  float glowA = glowAt(p);
  vec4 outside = vec4(vec3(glowA), glowA) * barCov;

  vec2 lc = u_lens.xy;
  vec2 lh = u_lens.zw;
  float dL = sdRoundBox(p - lc, lh, u_lensR);
  if (dL > aa) {
    gl_FragColor = outside;
    return;
  }

  float d = -dL;
  vec2 n = roundBoxNormal(p - lc, lh, u_lensR);

  float t = clamp(1.0 - d / 10.0, 0.0, 0.995);
  float disp = min(17.0 * t / sqrt(1.0 - t * t), 24.0) * lift;
  float bias = clamp(disp * 0.22, 0.0, 4.0);
  vec2 qr = p + n * disp * 1.05;
  vec2 qg = p + n * disp;
  vec2 qb = p + n * disp * 0.95;

  vec2 lr = toLocal(qr);
  vec2 lg = toLocal(qg);
  vec2 lb = toLocal(qb);
  float aaL = aa / barScale * (1.0 + disp * 0.35);
  vec4 gr4 = barGlass(lr, aaL, glowAt(qr));
  vec4 gg4 = barGlass(lg, aaL, glowAt(qg));
  vec4 gb4 = barGlass(lb, aaL, glowAt(qb));
  vec4 glass = vec4(gr4.r, gg4.g, gb4.b, gg4.a);

  float pillMix = 1.0 - smoothstep(0.0, 0.45, lift);
  float pa = 0.13 * pillMix;
  glass = vec4(vec3(pa), pa) + glass * (1.0 - pa);
  float hl = 0.18 * pillMix * (1.0 - smoothstep(0.0, 0.5 + aa, d)) * smoothstep(0.2, 0.7, -n.y);
  glass = vec4(vec3(hl), hl) + glass * (1.0 - hl);

  vec3 itemCol = mix(u_tint, mix(u_tint, vec3(1.0), 0.14 + 0.32 * u_bright), lift);
  float ir = itemAlpha(lr, bias);
  float ig = itemAlpha(lg, bias);
  float ib = itemAlpha(lb, bias);
  vec4 col = vec4(
    itemCol.r * ir + glass.r * (1.0 - ir),
    itemCol.g * ig + glass.g * (1.0 - ig),
    itemCol.b * ib + glass.b * (1.0 - ib),
    ig + glass.a * (1.0 - ig)
  );

  float light = lift * (0.035 + 0.05 * u_bright);
  col = vec4(vec3(light), light) + col * (1.0 - light);

  vec2 key = normalize(vec2(-0.55, -1.0));
  float facing = 0.08 + 0.42 * pow(max(dot(n, key), 0.0), 2.0) + 0.26 * pow(max(dot(n, -key), 0.0), 2.0);
  float band = smoothstep(0.35, 0.95, d) * (1.0 - smoothstep(1.3, 2.6, d));
  float spec = lift * band * facing;
  col = vec4(vec3(spec), spec) + col * (1.0 - spec);
  float ol = lift * 0.38 * (1.0 - smoothstep(0.0, 0.85, d));
  col = col * (1.0 - ol) + vec4(0.0, 0.0, 0.0, ol);

  float cov = 1.0 - smoothstep(-aa, aa, dL);
  gl_FragColor = col * cov + outside * (1.0 - cov);
}
`;

export type LensScene = {
  width: number;
  height: number;
  marginX: number;
  marginY: number;
  dpr: number;
  itemCenters: number[];
  tint: [number, number, number];
  drawItems: (ctx: CanvasRenderingContext2D, scale: number) => void;
};

type Uniforms = Record<string, WebGLUniformLocation | null>;

export class LensRenderer {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private uniforms: Uniforms = {};
  private texture: WebGLTexture;
  private scene: LensScene | null = null;
  private cleared = true;
  private texFill: [number, number] = [1, 1];

  private constructor(
    private canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    program: WebGLProgram,
    private buffer: WebGLBuffer,
    texture: WebGLTexture
  ) {
    this.gl = gl;
    this.program = program;
    this.texture = texture;
    for (const name of [
      "u_cssSize",
      "u_devSize",
      "u_margin",
      "u_barSize",
      "u_barT",
      "u_barS",
      "u_lens",
      "u_lensR",
      "u_lift",
      "u_itemScale",
      "u_bright",
      "u_glow",
      "u_items",
      "u_itemCount",
      "u_tint",
      "u_tex",
      "u_texFill",
    ]) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }
  }

  static create(canvas: HTMLCanvasElement): LensRenderer | null {
    const opts: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
    const gl = (canvas.getContext("webgl2", opts) || canvas.getContext("webgl", opts)) as WebGLRenderingContext | null;
    if (!gl) return null;
    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn("LensRenderer shader:", gl.getShaderInfoLog(shader));
        return null;
      }
      return shader;
    };
    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("LensRenderer program:", gl.getProgramInfoLog(program));
      return null;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    if (!buffer) return null;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    if (!texture) return null;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    return new LensRenderer(canvas, gl, program, buffer, texture);
  }

  setScene(scene: LensScene) {
    this.scene = scene;
    const cssW = scene.width + 2 * scene.marginX;
    const cssH = scene.height + 2 * scene.marginY;
    this.canvas.width = Math.round(cssW * scene.dpr);
    this.canvas.height = Math.round(cssH * scene.dpr);

    const scale = Math.min(4, scene.dpr * 1.25);
    const tex = document.createElement("canvas");
    const pot = (v: number) => 2 ** Math.ceil(Math.log2(Math.max(1, v)));
    tex.width = pot(scene.width * scale);
    tex.height = pot(scene.height * scale);
    this.texFill = [(scene.width * scale) / tex.width, (scene.height * scale) / tex.height];
    const ctx = tex.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, tex.width, tex.height);
    scene.drawItems(ctx, scale);

    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.cleared = false;
    this.clear();
  }

  draw(frame: MotionFrame) {
    const scene = this.scene;
    if (!scene) return;
    const gl = this.gl;
    const u = this.uniforms;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    gl.uniform2f(u.u_cssSize, scene.width + 2 * scene.marginX, scene.height + 2 * scene.marginY);
    gl.uniform2f(u.u_devSize, this.canvas.width, this.canvas.height);
    gl.uniform2f(u.u_margin, scene.marginX, scene.marginY);
    gl.uniform2f(u.u_barSize, scene.width, scene.height);
    gl.uniform2f(u.u_barT, frame.bar.tx, frame.bar.ty);
    gl.uniform2f(u.u_barS, frame.bar.sx, frame.bar.sy);
    gl.uniform4f(u.u_lens, frame.lens.cx, frame.lens.cy, frame.lens.hw, frame.lens.hh);
    gl.uniform1f(u.u_lensR, frame.lens.r);
    gl.uniform1f(u.u_lift, frame.lift);
    gl.uniform1f(u.u_itemScale, frame.itemScale);
    gl.uniform1f(u.u_bright, frame.bright);
    gl.uniform3f(u.u_glow, frame.glow.x, frame.glow.y, frame.glow.intensity);
    const items = new Float32Array(5);
    scene.itemCenters.slice(0, 5).forEach((x, i) => (items[i] = x));
    gl.uniform1fv(u.u_items, items);
    gl.uniform1i(u.u_itemCount, Math.min(5, scene.itemCenters.length));
    gl.uniform3f(u.u_tint, scene.tint[0], scene.tint[1], scene.tint[2]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(u.u_tex, 0);
    gl.uniform2f(u.u_texFill, this.texFill[0], this.texFill[1]);
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.cleared = false;
  }

  clear() {
    if (this.cleared) return;
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.cleared = true;
  }

  dispose() {
    const gl = this.gl;
    gl.deleteTexture(this.texture);
    gl.deleteBuffer(this.buffer);
    gl.deleteProgram(this.program);
  }
}
