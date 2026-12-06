import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SERVICES, hex } from '../data/services.ts';
import type { Service } from '../data/services.ts';
import { towerSound } from '../utils/towerSound.ts';

interface Props {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

interface Tower { s: Service; cap: THREE.Mesh; ring: THREE.Mesh; e: number }

// Las torres se retrasan para dejar el escudo visible al frente de la plataforma.
const TZ = -1.6;

// Color de la base de las columnas (gris pizarra).
const BASE_COLOR = 0x8a92a0;

// Cuánto se baja la escena (plataforma + columnas) dentro del cuadro.
const LOWER = 0;

// Profundidad de la pared de fondo.
const WALL_Z = -7.5;

const COLUMN_RADIUS = 0.6;

/**
 * Genera una textura procedural nítida con el título vertical centrado en la cara
 * frontal del cilindro blanco de cada columna.
 */
function createColumnLabelTexture(service: Service, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const circumference = 2 * Math.PI * COLUMN_RADIUS;
  const h = Math.round(w * (service.height / circumference));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Fondo blanco limpio de la columna
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const colorHex = hex(service.color);
  const centerX = w / 2; // u = 0.5 -> cara frontal (+Z) tras rotar el cilindro Math.PI
  const centerY = h / 2;

  // Franja vertical sutil de acento institucional en la cara frontal
  const barW = 10;
  ctx.fillStyle = colorHex;
  ctx.globalAlpha = 0.16;
  ctx.fillRect(centerX - 66, h * 0.08, barW, h * 0.84);
  ctx.globalAlpha = 1;

  // Texto vertical leyendo de abajo hacia arriba (-90 grados) dentro de la columna
  const label = service.title + (service.links.length === 1 ? ' ↗' : '');
  ctx.save();
  ctx.translate(centerX + 8, centerY);
  ctx.rotate(-Math.PI / 2);

  let fontSize = 58;
  const maxTextLength = h * 0.82;
  ctx.font = `700 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
  while (ctx.measureText(label).width > maxTextLength && fontSize > 26) {
    fontSize -= 2;
    ctx.font = `700 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1a2233';
  ctx.fillText(label, 0, 0);

  // Pequeño punto de color al inicio inferior del texto
  const halfLen = ctx.measureText(label).width / 2;
  ctx.fillStyle = colorHex;
  ctx.beginPath();
  ctx.arc(-halfLen - 22, 0, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crea el lienzo animado del sistema solar y espacio profundo para proyectar en la pared de fondo.
 */
function createSolarSystemBackdrop(maxAnisotropy: number) {
  const w = 1440;
  const h = 620;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const stars = Array.from({ length: 240 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.6 + Math.random() * 1.7,
    phase: Math.random() * Math.PI * 2,
    speed: 0.8 + Math.random() * 2.2,
    tint: Math.random() > 0.82 ? '#9fd3ff' : Math.random() > 0.9 ? '#ffe7b3' : '#ffffff'
  }));

  const asteroids = Array.from({ length: 95 }, () => ({
    angle: Math.random() * Math.PI * 2,
    rx: 255 + Math.random() * 26,
    speed: 0.08 + Math.random() * 0.05,
    size: 0.8 + Math.random() * 1.3
  }));

  const planets = [
    { name: 'Mercurio', rx: 92,  r: 4.5,  speed: 0.72, angle: 0.4,  color: '#b4bcc8', shade: '#6f7782' },
    { name: 'Venus',    rx: 130, r: 7.2,  speed: 0.52, angle: 2.1,  color: '#e8c48a', shade: '#a47942' },
    { name: 'Tierra',   rx: 174, r: 8.4,  speed: 0.38, angle: 4.2,  color: '#3c8dff', shade: '#19458c', earth: true },
    { name: 'Marte',    rx: 218, r: 6.2,  speed: 0.29, angle: 1.1,  color: '#e0694b', shade: '#8d311d' },
    { name: 'Júpiter',  rx: 318, r: 19.0, speed: 0.16, angle: 3.4,  color: '#dfb385', shade: '#996a42', jupiter: true },
    { name: 'Saturno',  rx: 416, r: 15.5, speed: 0.11, angle: 5.5,  color: '#ebd199', shade: '#9c834d', saturn: true },
    { name: 'Urano',    rx: 505, r: 10.5, speed: 0.075, angle: 0.9, color: '#8de0ea', shade: '#408b99' },
    { name: 'Neptuno',  rx: 582, r: 10.0, speed: 0.055, angle: 2.8, color: '#4c7dff', shade: '#223e94' }
  ];

  const cx = w * 0.5;
  const cy = h * 0.48;
  const tilt = 0.36; // Perspectiva elíptica de las órbitas

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  function draw(elapsed: number) {
    // 1. Fondo espacial profundo
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#030612');
    bg.addColorStop(0.55, '#070e24');
    bg.addColorStop(1, '#0c1530');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Nebulosas sutiles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const neb1 = ctx.createRadialGradient(w * 0.22, h * 0.32, 10, w * 0.22, h * 0.32, 340);
    neb1.addColorStop(0, 'rgba(65, 95, 220, 0.16)');
    neb1.addColorStop(0.5, 'rgba(30, 50, 140, 0.07)');
    neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, h);

    const neb2 = ctx.createRadialGradient(w * 0.78, h * 0.6, 10, w * 0.78, h * 0.6, 360);
    neb2.addColorStop(0, 'rgba(130, 40, 120, 0.15)');
    neb2.addColorStop(0.5, 'rgba(40, 110, 145, 0.06)');
    neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // 3. Estrellas centelleantes
    for (const st of stars) {
      const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * st.speed + st.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = st.tint;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Cometa ocasional
    const cometCycle = (elapsed * 0.12) % 1;
    if (cometCycle < 0.35) {
      const p = cometCycle / 0.35;
      const sx = w * (0.12 + p * 0.82);
      const sy = h * (0.14 + p * 0.24);
      const tail = ctx.createLinearGradient(sx, sy, sx - 90, sy - 26);
      tail.addColorStop(0, 'rgba(190, 235, 255, 0.85)');
      tail.addColorStop(1, 'rgba(190, 235, 255, 0)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 90, sy - 26);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Anillos orbitales elípticos
    for (const pl of planets) {
      ctx.strokeStyle = 'rgba(155, 195, 255, 0.16)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, pl.rx, pl.rx * tilt, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Cinturón de asteroides entre Marte y Júpiter
    ctx.fillStyle = 'rgba(190, 200, 220, 0.45)';
    for (const ast of asteroids) {
      const a = ast.angle + elapsed * ast.speed;
      const ax = cx + Math.cos(a) * ast.rx;
      const ay = cy + Math.sin(a) * ast.rx * tilt;
      ctx.fillRect(ax, ay, ast.size, ast.size);
    }

    // 7. Construir lista ordenada por profundidad Y (para pasar detrás/delante del Sol)
    type DrawBody = { y: number; render: () => void };
    const bodies: DrawBody[] = [];

    // Sol central
    bodies.push({
      y: cy,
      render: () => {
        const pulse = 1 + Math.sin(elapsed * 2.1) * 0.04;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const corona = ctx.createRadialGradient(cx, cy, 12, cx, cy, 92 * pulse);
        corona.addColorStop(0, 'rgba(255, 240, 170, 0.95)');
        corona.addColorStop(0.32, 'rgba(255, 170, 45, 0.55)');
        corona.addColorStop(0.65, 'rgba(255, 95, 20, 0.18)');
        corona.addColorStop(1, 'rgba(255, 70, 0, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(cx, cy, 92 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const sunDisc = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 34);
        sunDisc.addColorStop(0, '#fffbe6');
        sunDisc.addColorStop(0.55, '#ffd04d');
        sunDisc.addColorStop(1, '#f97316');
        ctx.fillStyle = sunDisc;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    for (const pl of planets) {
      const ang = pl.angle + elapsed * pl.speed;
      const px = cx + Math.cos(ang) * pl.rx;
      const py = cy + Math.sin(ang) * pl.rx * tilt;
      // Escala sutil de perspectiva (más grande cuando pasa al frente)
      const depthScale = 0.88 + 0.24 * ((Math.sin(ang) + 1) * 0.5);
      const pr = pl.r * depthScale;

      bodies.push({
        y: py,
        render: () => {
          // Anillo trasero de Saturno
          if (pl.saturn) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(-0.24);
            ctx.strokeStyle = 'rgba(225, 200, 150, 0.72)';
            ctx.lineWidth = 4.5 * depthScale;
            ctx.beginPath();
            ctx.ellipse(0, 0, pr * 2.15, pr * 0.62, 0, Math.PI, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Cuerpo del planeta con sombreado direccional hacia el Sol
          const dirX = cx - px;
          const dirY = cy - py;
          const len = Math.hypot(dirX, dirY) || 1;
          const lx = (dirX / len) * pr * 0.45;
          const ly = (dirY / len) * pr * 0.45;

          const grad = ctx.createRadialGradient(px + lx, py + ly, pr * 0.15, px, py, pr);
          grad.addColorStop(0, pl.color);
          grad.addColorStop(1, pl.shade);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();

          // Detalles de bandas para Júpiter o nubes para Tierra
          if (pl.jupiter) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = 'rgba(165, 95, 50, 0.42)';
            ctx.fillRect(px - pr, py - pr * 0.38, pr * 2, pr * 0.18);
            ctx.fillRect(px - pr, py + pr * 0.12, pr * 2, pr * 0.22);
            ctx.restore();
          } else if (pl.earth) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = 'rgba(85, 195, 115, 0.55)';
            ctx.beginPath();
            ctx.arc(px - pr * 0.25, py - pr * 0.1, pr * 0.42, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Luna orbitando la Tierra
            const mAng = elapsed * 2.2;
            const mx = px + Math.cos(mAng) * (pr + 7);
            const my = py + Math.sin(mAng) * (pr + 7) * 0.45;
            ctx.fillStyle = '#dde3ee';
            ctx.beginPath();
            ctx.arc(mx, my, 2.2 * depthScale, 0, Math.PI * 2);
            ctx.fill();
          }

          // Anillo delantero de Saturno
          if (pl.saturn) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(-0.24);
            ctx.strokeStyle = 'rgba(238, 215, 168, 0.88)';
            ctx.lineWidth = 4.5 * depthScale;
            ctx.beginPath();
            ctx.ellipse(0, 0, pr * 2.15, pr * 0.62, 0, 0, Math.PI);
            ctx.stroke();
            ctx.restore();
          }
        }
      });
    }

    bodies.sort((a, b) => a.y - b.y);
    for (const b of bodies) b.render();

    tex.needsUpdate = true;
  }

  draw(0);
  return { tex, draw };
}

export function ThreeCanvas({ selectedId, onSelect }: Props) {
  const stageRef = useRef<HTMLElement>(null);
  const selRef = useRef(selectedId);
  const cbRef = useRef(onSelect);
  const [off, setOff] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    selRef.current = selectedId;
    cbRef.current = onSelect;
  });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setOff(true);
      return;
    }
    const cv = renderer.domElement;
    stage.prepend(cv);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const sc = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    sc.add(new THREE.HemisphereLight(0xffffff, 0x8892a6, 2.8));
    const key = new THREE.DirectionalLight(0xffffff, 4);
    key.position.set(5, 9, 6);
    key.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.03;
      Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
      key.shadow.camera.updateProjectionMatrix();
    }
    sc.add(key);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(6.1, 6.1, 0.12, 96),
      new THREE.MeshStandardMaterial({ color: 0xe9ecf2, roughness: 0.9 })
    );
    disc.position.y = -0.06;
    disc.receiveShadow = !isSoftwareGl;
    sc.add(disc);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(6.1, 0.04, 8, 144),
      new THREE.MeshBasicMaterial({ color: 0x7b1034 })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.01;
    sc.add(rim);

    // Escudo ITD impreso en el piso.
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const crestTex = new THREE.TextureLoader().load('/logo_itdurango.png');
    crestTex.colorSpace = THREE.SRGBColorSpace;
    crestTex.anisotropy = maxAniso;
    const crestW = 6.2;
    const crest = new THREE.Mesh(
      new THREE.PlaneGeometry(crestW, crestW * (374 / 316)),
      new THREE.MeshBasicMaterial({
        map: crestTex,
        transparent: true,
        blending: THREE.MultiplyBlending,
        premultipliedAlpha: true,
        depthWrite: false
      })
    );
    crest.rotation.x = -Math.PI / 2;
    crest.position.set(0, 0.01, 1.0);
    crest.renderOrder = 1;
    sc.add(crest);

    // Piso gris del cuarto
    const roomFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 40),
      new THREE.MeshStandardMaterial({ color: 0x9aa1ae, roughness: 1 })
    );
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.set(0, -0.13, 5);
    roomFloor.receiveShadow = !isSoftwareGl;
    sc.add(roomFloor);

    // Pared de fondo espacial + mural animado del Sistema Solar
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 18),
      new THREE.MeshBasicMaterial({ color: 0x050918 })
    );
    wall.position.set(0, 8.87, WALL_Z);
    sc.add(wall);

    const solar = createSolarSystemBackdrop(maxAniso);
    const spaceScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 10.33),
      new THREE.MeshBasicMaterial({ map: solar.tex })
    );
    spaceScreen.position.set(0, 4.95, WALL_Z + 0.03);
    sc.add(spaceScreen);

    const columnTextures: THREE.CanvasTexture[] = [];
    const towers: Tower[] = [];
    const pick: THREE.Mesh[] = [];
    SERVICES.forEach((s) => {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z ?? TZ);
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.2, 0.3, 48),
        new THREE.MeshStandardMaterial({ color: BASE_COLOR, roughness: 0.55, metalness: 0.1 })
      );
      base.position.y = 0.15;

      const labelTex = createColumnLabelTexture(s, maxAniso);
      columnTextures.push(labelTex);
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(COLUMN_RADIUS, COLUMN_RADIUS, s.height, 40),
        new THREE.MeshStandardMaterial({
          map: labelTex,
          color: 0xffffff,
          roughness: 0.42,
          metalness: 0.04
        })
      );
      body.position.y = 0.3 + s.height / 2;
      // Rota el cilindro Pi radianes para centrar u = 0.5 hacia la cámara (+Z)
      body.rotation.y = Math.PI;

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.63, 0.63, 0.35, 40),
        new THREE.MeshStandardMaterial({
          color: s.color,
          roughness: 0.4,
          metalness: 0.2,
          emissive: s.color,
          emissiveIntensity: 0
        })
      );
      cap.position.y = 0.3 + s.height + 0.17;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.025, 16, 80),
        new THREE.MeshBasicMaterial({ color: s.color })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.3 + s.height + 0.75;
      [base, body, cap].forEach((m) => {
        m.castShadow = !isSoftwareGl;
        m.receiveShadow = !isSoftwareGl;
        m.userData.id = s.id;
        pick.push(m);
      });
      g.add(base, body, cap, ring);
      sc.add(g);
      towers.push({ s, cap, ring, e: 0 });
    });

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let px = 0;
    let hov: string | null = null;
    const hit = (e: PointerEvent | MouseEvent): string | null => {
      const r = cv.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const h = ray.intersectObjects(pick)[0];
      return h ? (h.object.userData.id as string) : null;
    };
    const onMove = (e: PointerEvent) => {
      px = calm ? 0 : ((e.clientX - cv.getBoundingClientRect().left) / cv.clientWidth) * 2 - 1;
      const id = hit(e);
      if (id && id !== hov) towerSound.hover(id);
      hov = id;
      cv.style.cursor = hov ? 'pointer' : 'default';
    };
    const onLeave = () => { hov = null; px = 0; };
    const onClick = (e: MouseEvent) => cbRef.current(hit(e));
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerleave', onLeave);
    cv.addEventListener('click', onClick);

    let W = 1, H = 1;
    const ro = new ResizeObserver(() => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      if (!W || !H) return;
      renderer.setSize(W, H, false);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
    });
    ro.observe(stage);

    const look = new THREE.Vector3(0, 1.3, 0);
    const lt = new THREE.Vector3();
    const tp = new THREE.Vector3();
    let last = performance.now();
    let elapsed = 0;
    let frameId = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!calm) elapsed += dt;

      const k = calm ? 1 : 1 - Math.exp(-3.5 * dt);
      const dist = Math.min(28, Math.max(12, 7.4 / (Math.tan((20 * Math.PI) / 180) * cam.aspect)));
      const sel = selRef.current;
      const t = towers.find((o) => o.s.id === sel);
      if (t) { tp.set(t.s.x * 0.55, 3.4 + LOWER, dist * 0.72); lt.set(t.s.x * 0.7, 1.5 + LOWER, t.s.z ?? TZ); }
      else { tp.set(px * 0.7, 5.6 + LOWER, dist); lt.set(0, 1.0 + LOWER, -0.6); }
      cam.position.lerp(tp, k);
      look.lerp(lt, k);
      cam.lookAt(look);

      towers.forEach((o) => {
        const on = o.s.id === sel;
        const h = o.s.id === hov;
        o.e += ((on ? 0.55 : h ? 0.3 : 0) - o.e) * (calm ? 1 : 1 - Math.exp(-8 * dt));
        (o.cap.material as THREE.MeshStandardMaterial).emissiveIntensity = o.e;
        if (!calm) o.ring.rotation.z += dt * (on ? 1.1 : 0.35);
      });

      if (!calm) solar.draw(elapsed);

      renderer.render(sc, cam);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerleave', onLeave);
      cv.removeEventListener('click', onClick);
      sc.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      columnTextures.forEach((tx) => tx.dispose());
      solar.tex.dispose();
      crestTex.dispose();
      renderer.dispose();
      cv.remove();
    };
  }, []);

  return (
    <section ref={stageRef} className={'stage' + (off ? ' off' : '')} aria-label="Vista 3D de los servicios">
      <button
        className="snd"
        onClick={() => {
          const next = !soundOn;
          towerSound.enabled = next;
          setSoundOn(next);
        }}
      >
        {soundOn ? 'Sonido: activado' : 'Sonido: silenciado'}
      </button>
    </section>
  );
}
