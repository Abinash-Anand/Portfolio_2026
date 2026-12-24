// The folding vertical carousel's renderer (owner choice, 2026-12-24; designTaskList.md DS1 and DS2, mockups in
// docs/design/mockups/experience-fold and how-i-engineer). One full-width card per item on a drum: the card in focus is
// flat; past its top and bottom edges a card bends over a curve (radius about 27% of the card's height) away from the
// viewer, darkens and fades as it turns. With scroll speed the card's sides trail, it stretches a little and the
// colours split at the fold; a warm glow sits on the crease. A soft mesh (24 × 80 cells) per card, one texture each,
// drawn farthest first. Frames come from the shared scene engine (src/engine/sceneFrames.ts), never from a loop of its
// own. Returns null where WebGL is missing or would be software-rendered; the view then shows its plain list.

const VERTEX = `precision highp float;
attribute vec2 a;
uniform vec2 screen, card;
uniform float cy, centreY, fold, radius, persp, vel, time;
varying vec2 vUv; varying float vTh, vOff;
void main(){
  vec2 hs = screen * .5;
  float uu = (a.x - .5) * 2.;
  float sx = (a.x - .5) * card.x;
  float sy = cy + (a.y - .5) * card.y;
  sy += vel * card.y * .07 * uu * uu;
  float e = abs(sy) - fold;
  float th = max(e, 0.) / radius;
  float tc = min(th, 1.8);
  float y = e > 0. ? sign(sy) * (fold + radius * sin(tc)) : sy;
  float z = e > 0. ? radius * (1. - cos(tc)) : 0.;
  float s = persp / (persp + z);
  float sag = sin(a.y * 3.14159);
  float x = sx * s * (1. + abs(vel) * .035 * sag) * (1. + .035 * min(th, 1.6));
  y = y * s + vel * vel * card.y * .012 * sin(uu * 3. + time * 1.4);
  vUv = a; vTh = th;
  vOff = (.006 * min(th, 1.5) + abs(vel) * .01) * sign(sy);
  gl_Position = vec4(x / hs.x, -(y + centreY) / hs.y, 0., 1.);
}`;

const FRAGMENT = `precision mediump float;
uniform sampler2D t0; uniform float shadeMin, creaseMax; uniform vec3 glow;
varying vec2 vUv; varying float vTh, vOff;
vec4 s(vec2 uv){ vec2 m = step(vec2(0.), uv) * step(uv, vec2(1.)); return texture2D(t0, uv) * m.x * m.y; }
void main(){
  vec4 c = s(vUv), r = s(vUv + vec2(0., vOff)), b = s(vUv - vec2(0., vOff));
  vec4 col = vec4(r.r, c.g, b.b, max(c.a, max(r.a, b.a)));
  float shade = mix(1., shadeMin, smoothstep(.0, 1.5, vTh));
  float crease = smoothstep(.0, .18, vTh) * (1. - smoothstep(.18, .9, vTh)) * creaseMax;
  float fade = 1. - smoothstep(1.35, 1.8, vTh);
  gl_FragColor = vec4((col.rgb * shade + col.a * crease * glow) * fade, col.a * fade);
}`;

const SEG_X = 24;
const SEG_Y = 80;

export type FoldLayout = {
  /** Card size, the gap between cards and the card's vertical offset from the stage centre, in CSS px. */
  readonly width: number;
  readonly height: number;
  readonly gap: number;
  readonly offsetY: number;
};

export type FoldFrame = {
  readonly layout: FoldLayout;
  /** Position along the drum in cards (0 = first card in focus). */
  readonly position: number;
  /** -1 … 1: scroll speed, already scaled. */
  readonly velocity: number;
  readonly time: number;
};

export type FoldDrum = {
  setCards(cards: readonly TexImageSource[]): void;
  resize(width: number, height: number, ratio: number): void;
  draw(frame: FoldFrame): void;
  dispose(options?: { loseContext?: boolean }): void;
};

/** `shade`: how dark a card gets at the back of the fold; `crease`: the glow on the crease (the mockups: Experience
 * .28 / .22, How I engineer .3 / .2). `glow` is the crease colour as 0–1 RGB. */
export function createFoldDrum(canvas: HTMLCanvasElement, options: { shade: number; crease: number; glow: readonly [number, number, number] }): FoldDrum | null {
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
  const uniform = Object.fromEntries(["screen", "card", "cy", "centreY", "fold", "radius", "persp", "vel", "time", "t0", "shadeMin", "creaseMax", "glow"].map((name) => [name, gl.getUniformLocation(program, name)]));
  gl.uniform1i(uniform.t0!, 0);
  gl.uniform1f(uniform.shadeMin!, options.shade);
  gl.uniform1f(uniform.creaseMax!, options.crease);
  gl.uniform3f(uniform.glow!, ...options.glow);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  let textures: WebGLTexture[] = [];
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
  const release = () => textures.forEach((texture) => gl.deleteTexture(texture));

  return {
    setCards(cards) {
      release();
      textures = cards.map(upload);
    },
    resize(cssWidth, cssHeight, ratio) {
      width = cssWidth;
      height = cssHeight;
      canvas.width = Math.round(cssWidth * ratio);
      canvas.height = Math.round(cssHeight * ratio);
    },
    draw({ layout, position: at, velocity, time }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!textures.length) return;
      gl.uniform2f(uniform.screen!, width, height);
      gl.uniform2f(uniform.card!, layout.width, layout.height);
      gl.uniform1f(uniform.centreY!, layout.offsetY);
      gl.uniform1f(uniform.fold!, layout.height / 2 + 1);
      gl.uniform1f(uniform.radius!, Math.round(layout.height * 0.27));
      gl.uniform1f(uniform.persp!, Math.max(width, height) * 1.1);
      gl.uniform1f(uniform.vel!, velocity);
      gl.uniform1f(uniform.time!, time / 1000);
      const step = layout.height + layout.gap;
      textures
        .map((texture, index) => ({ texture, cy: (index - at) * step }))
        .filter(({ cy }) => Math.abs(cy) <= layout.height * 2.2)
        .sort((a, b) => Math.abs(b.cy) - Math.abs(a.cy))
        .forEach(({ texture, cy }) => {
          gl.uniform1f(uniform.cy!, cy);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
        });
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

/** Renderers that draw WebGL on the CPU. Chrome does not count SwiftShader as a "major performance caveat", yet the
 * drum's full-width cards cost about 100 ms a frame there; those browsers get the calm list. */
export const softwareRenderer = /swiftshader|llvmpipe|softpipe|software|microsoft basic render|\bwarp\b/i;

// Whether this browser can draw the drum, probed once before a fold first renders (no drum flashing up and swapping
// for the list). The server render assumes yes.
let probe: boolean | undefined;
export function canDrawFold(): boolean {
  if (typeof document === "undefined" || typeof document.createElement !== "function") return true;
  if (probe === undefined) {
    try {
      const canvas = document.createElement("canvas");
      const drum = createFoldDrum(canvas, { shade: 0.3, crease: 0.2, glow: [1, 1, 1] });
      probe = !!drum && !softwareRenderer.test(rendererOf(canvas));
      drum?.dispose({ loseContext: true });
    } catch {
      probe = false;
    }
  }
  return probe;
}

function rendererOf(canvas: HTMLCanvasElement): string {
  const gl = canvas.getContext("webgl") as WebGLRenderingContext | null;
  if (!gl) return "";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
}

/** The card size for a stage (the mockups' layout): up to 1240 px wide beside the rail; on phones the full width
 * less 16 px a side. `tall` is the share of the screen height a card may take (Experience .58, How I engineer .6;
 * phones .56 / .6) and `aspect` its height for its width (.52 / .5). */
export function foldLayout(stageWidth: number, stageHeight: number, shape: { tall: number; tallPhone: number; aspect: number }): FoldLayout {
  const small = stageWidth < 800;
  const width = Math.round(small ? stageWidth - 32 : Math.min(stageWidth - 2 * Math.max(18, Math.min(64, stageWidth * 0.04)) - 120, 1240));
  const height = small ? Math.round(stageHeight * shape.tallPhone) : Math.round(Math.min(stageHeight * shape.tall, width * shape.aspect));
  return { width, height, gap: Math.round(height * 0.1), offsetY: small ? -stageHeight * 0.03 : stageHeight * 0.01 };
}

/** Scroll progress (0–1) to a position along the drum, settling softly on whole cards. */
export function foldPosition(progress: number, count: number): number {
  if (count < 2) return 0;
  const raw = Math.min(1, Math.max(0, progress)) * (count - 1);
  const whole = Math.min(Math.floor(raw), count - 2);
  const fraction = raw - whole;
  return whole + fraction + (fraction * fraction * (3 - 2 * fraction) - fraction) * 0.55;
}
