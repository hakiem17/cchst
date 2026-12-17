"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Pause, Play, Repeat, RotateCcw, SkipForward } from "lucide-react";
import * as THREE from "three";
import { siteConfig } from "@/config/site";
import type { PriorityProgram } from "@/data/programs";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";

interface HeroScene3DProps {
  programs: PriorityProgram[];
}

interface CardDatum {
  cta?: boolean;
  no: string;
  judul: string;
  warna: string;
  teks: string;
  anchor: string;
  href?: string;
}

interface GridRect {
  x: number;
  y: number;
  w: number;
  h: number;
  vw: number;
  vh: number;
  c: number;
  r: number;
}

interface CardInstance {
  i: number;
  d: CardDatum;
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  geo: THREE.PlaneGeometry;
  mat: THREE.ShaderMaterial;
  mesh: THREE.Mesh;
  rect: GridRect | null;
}

type PlaybackPhase = "playing" | "paused" | "finished";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

const VERTEX_SHADER = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FRAGMENT_SHADER = `uniform sampler2D map;uniform float aspect,radius;varying vec2 vUv;
void main(){
  vec2 q=(abs(vUv-.5)-.5)*vec2(aspect,1.)+radius;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
  float px=fwidth(d),a=1.-smoothstep(-px,px,d);
  if(a<.01)discard;
  vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;
  vec3 c=texture2D(map,uv).rgb;
  float edge=smoothstep(-.012-px,-.012,d);
  gl_FragColor=vec4(mix(c,vec3(1.),edge*.1),a);
}`;

function wrapText(
  g: CanvasRenderingContext2D,
  text: string,
  maxW: number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = t;
    }
  }
  lines.push(line);
  return lines;
}

/**
 * Kecepatan progres otomatis (total ±10,5 detik):
 * - 0.00–0.14 (~2,0 dtk): judul & keterangan pembuka tampil terbaca
 * - 0.14–0.68 (~5,8 dtk): pita kartu 3D melengkung halus melintasi layar
 * - 0.68–1.00 (~2,7 dtk): kartu mendarat rapi ke grid interaktif 4×2
 */
function progressSpeedAt(p: number): number {
  if (p < 0.14) return 0.14 / 2.0;
  if (p < 0.68) return 0.54 / 5.8;
  return 0.32 / 2.7;
}

const LOOP_HOLD_SECONDS = 5.0;

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const getReducedMotionServerSnapshot = () => false;

export function HeroScene3D({ programs }: HeroScene3DProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const l1Ref = useRef<HTMLDivElement>(null);
  const l2Ref = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const crossRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const botPRef = useRef<HTMLParagraphElement>(null);
  const botMidRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timelineBarRef = useRef<HTMLDivElement>(null);
  const timelineFillRef = useRef<HTMLDivElement>(null);

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const [noWebGL, setNoWebGL] = useState(false);
  const [phase, setPhase] = useState<PlaybackPhase>("playing");
  const [loopEnabled, setLoopEnabled] = useState(false);

  const controllerRef = useRef({
    playing: true,
    loop: false,
    progress: 0,
    holdElapsed: 0,
    hoveringCard: false,
    forceDirty: () => {},
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const reduce = reducedMotion;

    if (reduce) {
      controllerRef.current.progress = 1;
      controllerRef.current.playing = false;
    } else {
      controllerRef.current.progress = 0;
      controllerRef.current.playing = true;
      controllerRef.current.holdElapsed = 0;
    }

    const items: CardDatum[] = programs.map((p) => ({
      no: String(p.no),
      judul: p.judul,
      warna: p.warna,
      teks: p.teks,
      anchor: p.id,
    }));
    items.push({
      cta: true,
      no: "→",
      judul: "Buka Dashboard",
      warna: "#0b1d3a",
      teks: "#ffffff",
      anchor: "dashboard",
      href: siteConfig.links.dashboard,
    });

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
      });
    } catch {
      queueMicrotask(() => setNoWebGL(true));
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const FOV = 35;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    let dirty = true;
    controllerRef.current.forceDirty = () => {
      dirty = true;
    };

    /* ---------- jalur pita ---------- */
    let path: THREE.CatmullRomCurve3;
    let PATH_L = 1;
    const SAMPLES = 1200;
    const pathP: THREE.Vector3[] = [];
    const pathT: THREE.Vector3[] = [];
    const PH0 = -1.5;
    const PH1 = Math.PI * 2 + 1.35;

    function buildPath() {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        const ph = mix(PH0, PH1, t);
        const cs = Math.cos(ph);
        const u = 2 * t - 1;
        const depth = cs > 0 ? 7.6 + 16.4 * cs ** 0.9 : 7.6 + 2.2 * cs;
        const edge =
          0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
        pts.push(
          new THREE.Vector3(
            edge * Math.sin(ph) * depth * 0.561,
            0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63,
            -depth,
          ),
        );
      }
      path = new THREE.CatmullRomCurve3(pts, false, "centripetal");
      path.arcLengthDivisions = 1500;
      PATH_L = path.getLength();
      pathP.length = 0;
      pathT.length = 0;
      for (let i = 0; i <= SAMPLES; i++) {
        const u = i / SAMPLES;
        pathP.push(path.getPointAt(u));
        pathT.push(path.getTangentAt(u));
      }
    }

    const at = (s: number, op: THREE.Vector3, ot: THREE.Vector3) => {
      const f = clamp(s / PATH_L) * SAMPLES;
      const i = Math.min(SAMPLES - 1, Math.floor(f));
      const k = f - i;
      op.lerpVectors(pathP[i], pathP[i + 1], k);
      ot.lerpVectors(pathT[i], pathT[i + 1], k).normalize();
    };

    /* ---------- kartu: tekstur digambar dari data program ---------- */
    const CARD_W = 2.1;
    const CARD_H = 1.32;
    const GAP = 0.03;
    const STEP = CARD_W + GAP;
    const NX = 28;
    const NY = 3;
    const TW = 840;
    const TH = 528;

    const getResolvedFonts = () => {
      const sans =
        getComputedStyle(document.body).fontFamily ||
        '"Inter Tight", system-ui, sans-serif';
      const mono =
        (botMidRef.current && getComputedStyle(botMidRef.current).fontFamily) ||
        '"IBM Plex Mono", ui-monospace, monospace';
      return { sans, mono };
    };

    function paint(c: CardInstance, d: CardDatum) {
      const g = c.ctx;
      const { sans, mono } = getResolvedFonts();
      g.clearRect(0, 0, TW, TH);
      g.fillStyle = d.warna;
      g.fillRect(0, 0, TW, TH);
      if (d.cta) {
        g.strokeStyle = "rgba(255,255,255,.55)";
        g.lineWidth = 4;
        g.strokeRect(2, 2, TW - 4, TH - 4);
      }
      g.fillStyle = d.teks;
      g.textBaseline = "alphabetic";
      g.font = `500 30px ${mono}`;
      g.fillText(d.cta ? "COMMAND CENTER HST" : "PROGRAM PRIORITAS", 48, 72);
      g.font = `600 230px ${sans}`;
      g.fillText(d.no, 40, 300);
      g.font = `600 58px ${sans}`;
      const lines = wrapText(g, d.judul, TW - 96).slice(0, 3);
      const lh = 64;
      const y0 = TH - 48 - (lines.length - 1) * lh;
      lines.forEach((l, k) => g.fillText(l, 48, y0 + k * lh));
      c.tex.needsUpdate = true;
      dirty = true;
    }

    const cards: CardInstance[] = items.map((d, i) => {
      const cv = document.createElement("canvas");
      cv.width = TW;
      cv.height = TH;
      const ctx = cv.getContext("2d")!;
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          map: { value: tex },
          aspect: { value: CARD_W / CARD_H },
          radius: { value: 0.018 },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);
      const instance: CardInstance = {
        i,
        d,
        cv,
        ctx,
        tex,
        geo,
        mat,
        mesh,
        rect: null,
      };
      paint(instance, d);
      return instance;
    });

    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) {
            cards.forEach((c) => paint(c, c.d));
          }
        })
        .catch(() => {});
    }

    /* ---------- tata letak ---------- */
    const GZ = 8;
    let W = 1;
    let H = 1;
    let asp = 1;
    let cols = 4;
    let rows = 2;
    let tanH = 0.3153;

    function resize() {
      const rect = stage!.getBoundingClientRect();
      W = Math.max(1, rect.width || window.innerWidth);
      H = Math.max(1, rect.height || window.innerHeight);
      asp = W / H;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H, false);
      camera.aspect = asp;
      camera.fov =
        asp < 16 / 9 ? (Math.atan(0.561 / asp) * 360) / Math.PI : FOV;
      camera.updateProjectionMatrix();
      tanH = Math.tan((camera.fov * Math.PI) / 360);
      cols = asp < 0.9 ? 2 : 4;
      rows = asp < 0.9 ? 4 : 2;
      dirty = true;
    }

    window.addEventListener("resize", resize);
    resize();
    buildPath();

    function grid(i: number): GridRect {
      const vh = 2 * GZ * tanH;
      const vw = vh * asp;
      const gw = vw * (cols === 4 ? 0.8 : 0.88);
      const gap = gw * 0.017;
      const cw = (gw - gap * (cols - 1)) / cols;
      const ch = cw / (CARD_W / CARD_H);
      const gh = ch * rows + gap * 1.6 * (rows - 1);
      const c = i % cols;
      const r = Math.floor(i / cols);
      return {
        x: -gw / 2 + cw / 2 + c * (cw + gap),
        y: gh / 2 - ch / 2 - r * (ch + gap * 1.6),
        w: cw,
        h: ch,
        vw,
        vh,
        c,
        r,
      };
    }

    /* ---------- pose ---------- */
    const op = new THREE.Vector3();
    const ot = new THREE.Vector3();
    const up = new THREE.Vector3();
    const Y = new THREE.Vector3(0, 1, 0);
    const vp = new THREE.Vector3();

    function poseRibbon(c: CardInstance, head: number) {
      const pos = c.geo.attributes.position;
      const centre = head - c.i * STEP;
      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const lu = ix / NX - 0.5;
          const lv = 0.5 - iy / NY;
          at(centre + lu * CARD_W, op, ot);
          up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
          vp.copy(op).addScaledVector(up, lv * CARD_H);
          pos.setXYZ(k, vp.x, vp.y, vp.z);
        }
      }
      pos.needsUpdate = true;
    }

    function poseGrid(c: CardInstance, q: number) {
      const g = grid(c.i);
      const pos = c.geo.attributes.position;
      const dxk = g.c - (cols - 1) / 2;
      const dy = g.r < rows / 2 ? 1 : -1;
      const inner = g.c > 0 && g.c < cols - 1;
      const ox = dxk * 1.2 * g.vw * 0.62 * (1 - q);
      const oy = dy * g.vh * (inner ? 0.95 : 0.34) * (1 - q);
      const tilt = (1 - q) * 0.22 * (dxk || 0.5) * dy;
      const cs = Math.cos(tilt);
      const sn = Math.sin(tilt);
      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const x = (ix / NX - 0.5) * g.w;
          const y = (0.5 - iy / NY) * g.h;
          pos.setXYZ(
            k,
            g.x + ox + x * cs - y * sn,
            g.y + oy + x * sn + y * cs,
            -GZ - (1 - q) * 0.6 * Math.sin((ix / NX) * Math.PI),
          );
        }
      }
      pos.needsUpdate = true;
      c.rect = g;
    }

    const RIB_A = 0.14;
    const RIB_B = 0.63;
    const TOTAL = () => PATH_L + cards.length * STEP;

    function renderScene(pp: number) {
      const rise = 1 - out(span(pp, 0, 0.12));
      const run = mix(-50, W < 760 ? 120 : 76, span(pp, 0, 0.58));

      if (l1Ref.current) {
        l1Ref.current.style.transform = `translate3d(${run}vw,${rise * 34}vh,0)`;
      }
      if (l2Ref.current) {
        l2Ref.current.style.transform = `translate3d(${-run}vw,${rise * 34}vh,0)`;
      }
      if (capRef.current) {
        capRef.current.style.opacity = String(1 - span(pp, 0.08, 0.15));
        capRef.current.style.transform = `translate(-50%,calc(-50% + ${rise * 34}vh))`;
      }

      const botA = clamp(
        1 - ease(span(pp, 0.09, 0.15)) + ease(span(pp, 0.62, 0.72)),
      );
      if (botPRef.current) botPRef.current.style.opacity = String(botA);
      if (botMidRef.current) botMidRef.current.style.opacity = String(botA);

      const intro = 1 - span(pp, 0, 0.05);
      if (crossRef.current) crossRef.current.style.opacity = String(intro);
      if (glowRef.current) glowRef.current.style.opacity = String(intro);
      if (ruleRef.current) {
        ruleRef.current.style.transform = `scaleX(${ease(span(pp, 0.72, 0.86))})`;
      }

      if (timelineFillRef.current) {
        timelineFillRef.current.style.transform = `scaleX(${pp})`;
      }
      if (timelineBarRef.current) {
        timelineBarRef.current.style.opacity = pp >= 0.999 ? "0" : "1";
      }

      const pr = span(pp, RIB_A, RIB_B);
      const head = mix(0, TOTAL(), pr);

      for (const c of cards) {
        const s = head - c.i * STEP;
        const end = PATH_L - CARD_W;
        if (s < end) {
          c.mesh.visible = s > CARD_W;
          c.rect = null;
          if (c.mesh.visible) poseRibbon(c, head);
        } else if (c.i < cols * rows) {
          const st = mix(RIB_A, RIB_B, (end + c.i * STEP) / TOTAL());
          const q = out(span(pp, st, st + 0.13));
          c.mesh.visible = q > 0.001;
          if (c.mesh.visible) poseGrid(c, q);
          else c.rect = null;
        } else {
          c.mesh.visible = false;
          c.rect = null;
        }
      }

      renderer.render(scene, camera);
    }

    /* ---------- sorot dan klik kartu di grid ---------- */
    function hitAt(e: MouseEvent | PointerEvent): CardInstance | null {
      if (controllerRef.current.progress < 0.78) return null;
      const rect = stage!.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / W - 0.5;
      const ny = 0.5 - (e.clientY - rect.top) / H;
      let hit: CardInstance | null = null;
      for (const c of cards) {
        const g = c.rect;
        if (!g) continue;
        const x = nx * g.vw;
        const y = ny * g.vh;
        if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) {
          hit = c;
        }
      }
      return hit;
    }

    const onPointerMove = (e: PointerEvent) => {
      const hit = hitAt(e);
      controllerRef.current.hoveringCard = Boolean(hit);
      if (tooltipRef.current) {
        const rect = stage.getBoundingClientRect();
        tooltipRef.current.style.opacity = hit ? "1" : "0";
        if (hit) {
          tooltipRef.current.textContent = hit.d.judul;
          tooltipRef.current.style.transform = `translate(${e.clientX - rect.left + 14}px,${e.clientY - rect.top + 16}px)`;
        }
      }
      stage.style.cursor = hit ? "pointer" : "";
    };

    const onPointerLeave = () => {
      controllerRef.current.hoveringCard = false;
      if (tooltipRef.current) tooltipRef.current.style.opacity = "0";
      stage.style.cursor = "";
    };

    const onClick = (e: MouseEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest("a,button")) return;
      const hit = hitAt(e);
      if (!hit) return;
      if (hit.d.href) {
        window.location.assign(hit.d.href);
        return;
      }
      const el = document.getElementById(hit.d.anchor);
      if (el) el.scrollIntoView({ block: "center" });
    };

    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerleave", onPointerLeave);
    stage.addEventListener("click", onClick);

    /* ---------- loop otomatis berbasis waktu (tanpa scroll) ---------- */
    let lastRendered = -1;
    let prevTime = performance.now();

    function loop(now: number) {
      const dt = document.hidden ? 0 : Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      const ctrl = controllerRef.current;

      if (!reduce && !document.hidden && ctrl.playing) {
        if (ctrl.progress < 1) {
          ctrl.progress = clamp(
            ctrl.progress + dt * progressSpeedAt(ctrl.progress),
          );
          if (ctrl.progress >= 1) {
            ctrl.progress = 1;
            ctrl.holdElapsed = 0;
            if (!ctrl.loop) {
              ctrl.playing = false;
              setPhase("finished");
            }
          }
        } else if (ctrl.loop && !ctrl.hoveringCard) {
          ctrl.holdElapsed += dt;
          if (ctrl.holdElapsed >= LOOP_HOLD_SECONDS) {
            ctrl.progress = 0;
            ctrl.holdElapsed = 0;
          }
        }
      }

      if (ctrl.progress !== lastRendered || dirty) {
        renderScene(ctrl.progress);
        lastRendered = ctrl.progress;
        dirty = false;
      }
    }

    renderer.setAnimationLoop(loop);

    return () => {
      cancelled = true;
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", resize);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      stage.removeEventListener("click", onClick);

      for (const c of cards) {
        scene.remove(c.mesh);
        c.geo.dispose();
        c.mat.dispose();
        c.tex.dispose();
      }
      renderer.dispose();
    };
  }, [programs, reducedMotion]);

  function handleToggleLoop() {
    setLoopEnabled((prev) => {
      const next = !prev;
      const ctrl = controllerRef.current;
      ctrl.loop = next;
      if (next && phase === "finished") {
        ctrl.holdElapsed = 0;
        ctrl.playing = true;
        setPhase("playing");
      }
      return next;
    });
  }

  function handleTogglePlay() {
    const ctrl = controllerRef.current;
    if (phase === "finished") {
      ctrl.progress = 0;
      ctrl.holdElapsed = 0;
      ctrl.playing = true;
      ctrl.forceDirty();
      setPhase("playing");
      return;
    }
    const nextPlaying = !ctrl.playing;
    ctrl.playing = nextPlaying;
    setPhase(nextPlaying ? "playing" : "paused");
  }

  function handleSkipToGrid() {
    const ctrl = controllerRef.current;
    ctrl.progress = 1;
    ctrl.holdElapsed = 0;
    if (!ctrl.loop) {
      ctrl.playing = false;
      setPhase("finished");
    }
    ctrl.forceDirty();
  }

  function handleReplay() {
    const ctrl = controllerRef.current;
    ctrl.progress = 0;
    ctrl.holdElapsed = 0;
    ctrl.playing = true;
    ctrl.forceDirty();
    setPhase("playing");
  }

  const wrapperClasses = [
    reducedMotion ? "hst-reduce" : "",
    noWebGL ? "hst-nogl" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={rootRef} className={wrapperClasses}>
      <div className="hst-track">
        <main className="hst-stage" ref={stageRef} id="stage">
          <h1 aria-label={siteConfig.tagline}>
            <div className="hst-hl hst-l1" ref={l1Ref} aria-hidden="true">
              <span>MENYALA</span>
            </div>
            <div className="hst-hl hst-l2" ref={l2Ref} aria-hidden="true">
              <span>UNTUK HST</span>
            </div>
          </h1>

          <div className="hst-cap" ref={capRef}>
            Tujuh program kerja prioritas {siteConfig.regionFull}.
          </div>
          <div className="hst-glow" ref={glowRef} />
          <div className="hst-cross" ref={crossRef}>
            <i>+</i>
          </div>
          <div className="hst-rule" ref={ruleRef} />

          <canvas className="hst-gl" ref={canvasRef} aria-hidden="true" />

          <header className="hst-top">
            <BrandMark href="/" hideTextOnMobile />
            <nav className="hst-acts" aria-label="Akses cepat">
              <a href={siteConfig.links.dashboard} className="hst-pill">
                <span>DASHBOARD</span>
              </a>
              <Link href={siteConfig.links.sso} className="hst-pill">
                <i className="hst-pill-dot" aria-hidden="true" />
                <span>LOGIN SSO</span>
              </Link>
              <ThemeToggle />
            </nav>
          </header>

          {!reducedMotion && !noWebGL && (
            <div
              className="hst-controls"
              role="group"
              aria-label="Kontrol pemutaran animasi 3D"
            >
              {phase === "finished" ? (
                <button
                  type="button"
                  onClick={handleReplay}
                  className="hst-ctrl-btn"
                  aria-label="Putar ulang animasi 3D"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Putar Ulang</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="hst-ctrl-btn"
                    aria-label={
                      phase === "playing"
                        ? "Jeda animasi 3D"
                        : "Lanjutkan animasi 3D"
                    }
                  >
                    {phase === "playing" ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Jeda</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lanjut</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleSkipToGrid}
                    className="hst-ctrl-btn"
                    aria-label="Lewati animasi langsung ke grid kartu"
                  >
                    <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Grid</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleToggleLoop}
                aria-pressed={loopEnabled}
                className="hst-ctrl-btn"
                aria-label={
                  loopEnabled
                    ? "Matikan putar berulang otomatis"
                    : "Aktifkan putar berulang otomatis"
                }
              >
                <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Loop</span>
              </button>

              <a href="#program" className="hst-ctrl-btn hidden md:inline-flex">
                <span>7 Program ↓</span>
              </a>
            </div>
          )}

          <div
            className="hst-bot"
            role="contentinfo"
            aria-label="Ringkasan portal"
          >
            <p ref={botPRef}>
              Pantau tujuh program kerja prioritas Pemerintah{" "}
              {siteConfig.regionFull} dalam satu halaman.
            </p>
            <div className="hst-bot-mid" ref={botMidRef}>
              {siteConfig.sectors.map((sector, idx) => (
                <span key={sector}>
                  {idx > 0 && <s>/</s>}
                  {sector}
                </span>
              ))}
            </div>
            <a href={siteConfig.links.dashboard} className="hst-bot-r">
              BUKA DASHBOARD
            </a>
          </div>

          <div className="hst-card-tooltip" ref={tooltipRef} />

          {!reducedMotion && !noWebGL && (
            <div className="hst-timeline-bar" ref={timelineBarRef} aria-hidden="true">
              <div className="hst-timeline-fill" ref={timelineFillRef} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
