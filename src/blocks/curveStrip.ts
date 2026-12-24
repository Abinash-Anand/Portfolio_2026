// The curved work strip's renderer (owner choice, 2026-12-24; prototype "Work, curved"). Every card is a soft mesh
// (48 × 24 cells) drawn with WebGL: the centre card stays flat, cards toward the sides grow and flare like the inside of
// a cylinder, and with scroll speed the corners trail, the sides bulge and the colours split at the rim. Textures are
// uploaded once per card, so a frame is a handful of draw calls. Draws are driven by the shared scene engine
// (src/engine/sceneFrames.ts), never by a loop of its own. Returns null where WebGL is missing; the view then shows
// the plain grid.

const VERTEX = `precision highp float;
attribute vec2 a;
uniform vec2 screen, card;
uniform float cx, cy, vel, bend, lens, time;
varying vec2 vUv; varying float vX, vOff;
void main(){
  vec2 hs = screen * .5;
  float px = cx + (a.x - .5) * card.x, py = cy + (a.y - .5) * card.y;
  float nx = px / hs.x;
  float X = nx * (1. + lens * nx * nx);
  float vv = (a.y - .5) * 2.;
  float edge = .35 + abs(X);
  X += vel * .085 * vv * vv * edge;
  X += vel * .03 * X * abs(X);
  float sag = sin(a.x * 3.14159);
  float X2 = X * X;
  float Y = (py / hs.y) * (1. + bend * X2 + .32 * X2 * X2) * (1. + abs(vel) * .10 * sag * edge);
  Y += vel * vel * .025 * sin(X * 3. + time * 1.3) * edge;
  vUv = a; vX = X;
  float ax = abs(X);
  vOff = (.0018 * X * ax + .0045 * X * ax * ax * ax + abs(vel) * .016 * X) * hs.x / card.x;
  gl_Position = vec4(X, -Y, 0., 1.);
}`;

const FRAGMENT = `precision mediump float;
uniform sampler2D t0, t1; uniform float mixv; uniform vec3 glow;
varying vec2 vUv; varying float vX, vOff;
vec4 s(vec2 uv){ vec2 m = step(vec2(0.), uv) * step(uv, vec2(1.)); return mix(texture2D(t0, uv), texture2D(t1, uv), mixv) * m.x * m.y; }
void main(){
  vec4 c = s(vUv), r = s(vUv + vec2(vOff, 0.)), b = s(vUv - vec2(vOff, 0.));
  vec4 col = vec4(r.r, c.g, b.b, max(c.a, max(r.a, b.a)));
  float g = smoothstep(.78, 1.12, abs(vX));
  gl_FragColor = vec4(col.rgb + col.a * g * .42 * glow, col.a);
}`;

const SEG_X = 48;
const SEG_Y = 24;

export type CurveCard = { readonly still: TexImageSource; readonly hover: TexImageSource };
export type CurveFrame = {
  /** Card size and the vertical centre of the strip, in CSS px. */
  readonly card: { readonly width: number; readonly height: number; readonly gap: number; readonly centreY: number };
  /** Position along the strip in cards (0 = first card centred). */
  readonly position: number;
  /** Speed in cards per second. */
  readonly velocity: number;
  /** 0–1: the centre card's hover preview. */
  readonly hover: number;
  readonly time: number;
  readonly loop: boolean;
  readonly still: boolean;
};

export type CurveStrip = {
  setCards(cards: readonly CurveCard[]): void;
  resize(width: number, height: number, ratio: number): void;
  draw(frame: CurveFrame): void;
  /** Frees the GPU resources. The canvas keeps its context (React can run the setup again on the same canvas, as
   * StrictMode does in development); `loseContext` drops it too, for a throwaway canvas. */
  dispose(options?: { loseContext?: boolean }): void;
};

export function createCurveStrip(canvas: HTMLCanvasElement, glow: readonly [number, number, number]): CurveStrip | null {
  // failIfMajorPerformanceCaveat: no strip where WebGL would be software-rendered (slow devices, blocklisted GPUs): the grid.
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const shader = (type: number, source: string) => {
    const result = gl.createShader(type)!;
    gl.shaderSource(result, source);
    gl.compileShader(result);
    return result;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const vertices: number[] = [];
  const indices: number[] = [];
  for (let y = 0; y <= SEG_Y; y++) for (let x = 0; x <= SEG_X; x++) vertices.push(x / SEG_X, y / SEG_Y);
  for (let y = 0; y < SEG_Y; y++) {
    for (let x = 0; x < SEG_X; x++) {
      const i = y * (SEG_X + 1) + x;
      indices.push(i, i + 1, i + SEG_X + 1, i + 1, i + SEG_X + 2, i + SEG_X + 1);
    }
  }
  const vertexBuffer = gl.createBuffer();
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = Object.fromEntries(["screen", "card", "cx", "cy", "vel", "bend", "lens", "time", "t0", "t1", "mixv", "glow"].map((name) => [name, gl.getUniformLocation(program, name)]));
  gl.uniform1i(uniform.t0!, 0);
  gl.uniform1i(uniform.t1!, 1);
  gl.uniform3f(uniform.glow!, ...glow);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  let textures: { still: WebGLTexture; hover: WebGLTexture }[] = [];
  let width = 1;
  let height = 1;
  const upload = (source: TexImageSource) => {
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  };
  const release = () => textures.forEach(({ still, hover }) => { gl.deleteTexture(still); gl.deleteTexture(hover); });

  return {
    setCards(cards) {
      release();
      textures = cards.map((card) => ({ still: upload(card.still), hover: upload(card.hover) }));
    },
    resize(cssWidth, cssHeight, ratio) {
      width = cssWidth;
      height = cssHeight;
      canvas.width = Math.round(cssWidth * ratio);
      canvas.height = Math.round(cssHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(frame) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const count = textures.length;
      if (!count) return;
      const speed = frame.still ? 0 : Math.max(-1, Math.min(1, frame.velocity / 3.2));
      gl.uniform2f(uniform.screen!, width, height);
      gl.uniform2f(uniform.card!, frame.card.width, frame.card.height);
      gl.uniform1f(uniform.cy!, frame.card.centreY - height / 2);
      gl.uniform1f(uniform.vel!, speed);
      gl.uniform1f(uniform.time!, frame.time / 1000);
      gl.uniform1f(uniform.bend!, 0.14 + Math.abs(speed) * 0.22);
      gl.uniform1f(uniform.lens!, width < 800 ? 0.05 : 0.07);
      const step = frame.card.width + frame.card.gap;
      const base = Math.round(frame.position);
      const range = Math.ceil((width * 1.4) / step / 2) + 1;
      for (let k = -range; k <= range; k++) {
        const index = base + k;
        if (!frame.loop && (index < 0 || index >= count)) continue;
        const card = textures[((index % count) + count) % count]!;
        gl.uniform1f(uniform.cx!, (index - frame.position) * step);
        gl.uniform1f(uniform.mixv!, index === base ? frame.hover : 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, card.still);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, card.hover);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }
    },
    dispose(options) {
      release();
      textures = [];
      gl.deleteBuffer(vertexBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteProgram(program);
      if (options?.loseContext) gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** Scroll progress (0–1) to a position along the strip, with a soft pull toward whole cards and no dead stops. */
export function curvePosition(progress: number, count: number): number {
  const raw = Math.min(1, Math.max(0, progress)) * Math.max(0, count - 1);
  const whole = Math.min(Math.floor(raw), Math.max(0, count - 1));
  const fraction = raw - whole;
  return whole + fraction + (fraction * fraction * (3 - 2 * fraction) - fraction) * 0.6;
}
