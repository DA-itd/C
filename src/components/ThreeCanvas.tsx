import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import * as THREE from 'three';
import { SERVICES, hex } from '../data/services.ts';
import type { Service } from '../data/services.ts';

interface Props {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

interface Tower { s: Service; cap: THREE.Mesh; ring: THREE.Mesh; top: THREE.Vector3; e: number }

export function ThreeCanvas({ selectedId, onSelect }: Props) {
  const stageRef = useRef<HTMLElement>(null);
  const labels = useRef<(HTMLButtonElement | null)[]>([]);
  const selRef = useRef(selectedId);
  const cbRef = useRef(onSelect);
  const [off, setOff] = useState(false);

  // La escena se crea una sola vez; lee props actuales desde refs.
  useEffect(() => {
    selRef.current = selectedId;
    cbRef.current = onSelect;
  });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setOff(true);
      return;
    }
    const cv = renderer.domElement;
    stage.prepend(cv);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const sc = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    sc.add(new THREE.HemisphereLight(0xffffff, 0x8892a6, 2.8));
    const key = new THREE.DirectionalLight(0xffffff, 4);
    key.position.set(5, 9, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
    key.shadow.camera.updateProjectionMatrix();
    sc.add(key);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.ShadowMaterial({ opacity: 0.2 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    sc.add(floor);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(6.4, 6.4, 0.12, 72),
      new THREE.MeshStandardMaterial({ color: 0xe9ecf2, roughness: 0.9 })
    );
    disc.position.y = -0.06;
    disc.receiveShadow = true;
    sc.add(disc);

    const towers: Tower[] = [];
    const pick: THREE.Mesh[] = [];
    SERVICES.forEach((s) => {
      const g = new THREE.Group();
      g.position.x = s.x;
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.2, 0.3, 48),
        new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.6 })
      );
      base.position.y = 0.15;
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.6, s.height, 40),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.05 })
      );
      body.position.y = 0.3 + s.height / 2;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.63, 0.63, 0.35, 40),
        new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.4, metalness: 0.2, emissive: s.color, emissiveIntensity: 0 })
      );
      cap.position.y = 0.3 + s.height + 0.17;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.025, 16, 80), new THREE.MeshBasicMaterial({ color: s.color }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.3 + s.height + 0.75;
      [base, body, cap].forEach((m) => {
        m.castShadow = m.receiveShadow = true;
        m.userData.id = s.id;
        pick.push(m);
      });
      g.add(base, body, cap, ring);
      sc.add(g);
      towers.push({ s, cap, ring, top: new THREE.Vector3(s.x, 0.3 + s.height + 1.4, 0), e: 0 });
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
      hov = hit(e);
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
    const v = new THREE.Vector3();
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const k = calm ? 1 : 1 - Math.exp(-3.5 * dt);
      const dist = Math.min(20, Math.max(10.5, 4.9 / (Math.tan((20 * Math.PI) / 180) * cam.aspect)));
      const sel = selRef.current;
      const t = towers.find((o) => o.s.id === sel);
      if (t) { tp.set(t.s.x * 0.55, 2.4, dist * 0.72); lt.set(t.s.x * 0.7, 1.5, 0); }
      else { tp.set(px * 0.7, 3.4, dist); lt.set(0, 1.3, 0); }
      cam.position.lerp(tp, k);
      look.lerp(lt, k);
      cam.lookAt(look);

      towers.forEach((o, i) => {
        const on = o.s.id === sel;
        const h = o.s.id === hov;
        o.e += ((on ? 0.55 : h ? 0.3 : 0) - o.e) * (calm ? 1 : 1 - Math.exp(-8 * dt));
        (o.cap.material as THREE.MeshStandardMaterial).emissiveIntensity = o.e;
        if (!calm) o.ring.rotation.z += dt * (on ? 1.1 : 0.35);
        const el = labels.current[i];
        if (el) {
          v.copy(o.top).project(cam);
          el.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`;
        }
      });
      renderer.render(sc, cam);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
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
      renderer.dispose();
      cv.remove();
    };
  }, []);

  return (
    <section ref={stageRef} className={'stage' + (off ? ' off' : '')} aria-label="Vista 3D de los servicios">
      {SERVICES.map((s, i) => (
        <button
          key={s.id}
          ref={(el) => { labels.current[i] = el; }}
          className="lab"
          tabIndex={-1}
          aria-hidden="true"
          aria-current={selectedId === s.id}
          style={{ '--c': hex(s.color) } as CSSProperties}
          onClick={() => onSelect(s.id)}
        >
          {s.title}
        </button>
      ))}
    </section>
  );
}
