"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const depthStops = [
  { id: "surface", label: "Surface", depth: 0, progress: 0 },
  { id: "twilight", label: "Twilight", depth: 200, progress: 0.17 },
  { id: "midnight", label: "Midnight", depth: 1000, progress: 0.37 },
  { id: "abyssal", label: "Abyssal", depth: 4000, progress: 0.58 },
  { id: "hadal", label: "Hadal", depth: 6000, progress: 0.78 },
];

function depthAt(progress: number) {
  const extended = [...depthStops, { ...depthStops.at(-1)!, progress: 1 }];

  for (let index = 0; index < extended.length - 1; index += 1) {
    const start = extended[index];
    const end = extended[index + 1];

    if (progress <= end.progress) {
      const span = end.progress - start.progress || 1;
      const local = (progress - start.progress) / span;
      return Math.max(
        0,
        Math.round((start.depth + (end.depth - start.depth) * local) / 10) * 10,
      );
    }
  }

  return 6000;
}

function activeZoneAt(progress: number) {
  let active = 0;
  depthStops.forEach((stop, index) => {
    if (progress >= stop.progress - 0.035) active = index;
  });
  return active;
}

function BiolumeScene({
  hostRef,
  progressRef,
  signalRef,
}: {
  hostRef: React.RefObject<HTMLDivElement | null>;
  progressRef: React.MutableRefObject<number>;
  signalRef: React.MutableRefObject<boolean>;
}) {
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      host.classList.add("scene-unavailable");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.domElement.className = "webgl-canvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);
    host.classList.add("scene-ready");

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x02050d, 0.055);

    const camera = new THREE.PerspectiveCamera(
      40,
      window.innerWidth / window.innerHeight,
      0.1,
      100,
    );
    camera.position.set(0, 0, 7.2);

    scene.add(new THREE.AmbientLight(0x153b5e, 1.2));
    const cyanLight = new THREE.PointLight(0x62f4ee, 22, 15, 1.4);
    cyanLight.position.set(2.5, 2, 4);
    scene.add(cyanLight);
    const violetLight = new THREE.PointLight(0x7b61ff, 18, 15, 1.4);
    violetLight.position.set(-3, -1, 2);
    scene.add(violetLight);
    const coralLight = new THREE.PointLight(0xff7467, 8, 9, 1.8);
    coralLight.position.set(1, -3, 1);
    scene.add(coralLight);

    const creature = new THREE.Group();
    scene.add(creature);

    const bellMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x7b61ff,
      emissive: 0x123f58,
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.02,
      transmission: 0.62,
      thickness: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(
        1.35,
        56,
        30,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.64,
      ),
      bellMaterial,
    );
    bell.scale.set(1, 0.86, 1);
    bell.position.y = 0.62;
    creature.add(bell);

    const bellWire = new THREE.Mesh(
      new THREE.SphereGeometry(
        1.38,
        22,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.64,
      ),
      new THREE.MeshBasicMaterial({
        color: 0x9ffdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
    );
    bellWire.scale.set(1, 0.86, 1);
    bellWire.position.y = 0.62;
    creature.add(bellWire);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1.11, 0.025, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0x62f4ee,
        transparent: true,
        opacity: 0.82,
      }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;
    creature.add(rim);

    const innerGlow = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.48, 3),
      new THREE.MeshBasicMaterial({
        color: 0x62f4ee,
        wireframe: true,
        transparent: true,
        opacity: 0.46,
      }),
    );
    innerGlow.position.y = 0.52;
    innerGlow.scale.y = 1.35;
    creature.add(innerGlow);

    const nucleusMaterial = new THREE.MeshBasicMaterial({
      color: 0xeaffff,
      transparent: true,
      opacity: 0.94,
    });
    const nucleus = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 20, 20),
      nucleusMaterial,
    );
    nucleus.position.y = 0.58;
    creature.add(nucleus);

    const tentacles = new THREE.Group();
    const tentacleMeshes: THREE.Mesh[] = [];
    for (let index = 0; index < 14; index += 1) {
      const angle = (index / 14) * Math.PI * 2;
      const radius = 0.28 + (index % 4) * 0.13;
      const length = 1.8 + (index % 5) * 0.25;
      const start = new THREE.Vector3(
        Math.cos(angle) * radius,
        0.04,
        Math.sin(angle) * radius,
      );
      const curve = new THREE.CatmullRomCurve3([
        start,
        new THREE.Vector3(
          Math.cos(angle) * (radius + 0.08),
          -length * 0.32,
          Math.sin(angle) * (radius + 0.08),
        ),
        new THREE.Vector3(
          Math.cos(angle + 0.34) * (radius + 0.18),
          -length * 0.7,
          Math.sin(angle + 0.34) * (radius + 0.18),
        ),
        new THREE.Vector3(
          Math.cos(angle - 0.18) * (radius + 0.28),
          -length,
          Math.sin(angle - 0.18) * (radius + 0.28),
        ),
      ]);
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.009 + (index % 3) * 0.004, 5),
        new THREE.MeshBasicMaterial({
          color: index % 4 === 0 ? 0x7b61ff : 0x62f4ee,
          transparent: true,
          opacity: 0.28 + (index % 4) * 0.1,
          depthWrite: false,
        }),
      );
      mesh.userData.phase = index * 0.73;
      tentacles.add(mesh);
      tentacleMeshes.push(mesh);
    }
    creature.add(tentacles);

    const orbitalGroup = new THREE.Group();
    const orbitals: THREE.Mesh[] = [];
    [1.65, 1.92, 2.2].forEach((radius, index) => {
      const orbital = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.008, 4, 128),
        new THREE.MeshBasicMaterial({
          color: index === 2 ? 0xff7467 : index === 1 ? 0x7b61ff : 0x62f4ee,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        }),
      );
      orbital.rotation.set(0.58 + index * 0.42, index * 0.32, index * 0.72);
      orbitalGroup.add(orbital);
      orbitals.push(orbital);
    });
    creature.add(orbitalGroup);

    const pingGroup = new THREE.Group();
    const pings: THREE.Mesh[] = [];
    for (let index = 0; index < 4; index += 1) {
      const ping = new THREE.Mesh(
        new THREE.TorusGeometry(1.55, 0.006, 4, 128),
        new THREE.MeshBasicMaterial({
          color: 0x62f4ee,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        }),
      );
      ping.rotation.x = Math.PI / 2.25;
      ping.userData.offset = index / 4;
      pingGroup.add(ping);
      pings.push(ping);
    }
    creature.add(pingGroup);

    const particleCount = 1050;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSizes = new Float32Array(particleCount);
    for (let index = 0; index < particleCount; index += 1) {
      particlePositions[index * 3] = (Math.random() - 0.5) * 17;
      particlePositions[index * 3 + 1] = (Math.random() - 0.5) * 11;
      particlePositions[index * 3 + 2] = (Math.random() - 0.5) * 9 - 1;
      particleSizes[index] = Math.random();
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3),
    );
    particleGeometry.setAttribute(
      "size",
      new THREE.BufferAttribute(particleSizes, 1),
    );
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({
        color: 0x8cefeb,
        size: 0.025,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    );
    scene.add(particles);

    const pointer = { x: 0, y: 0 };
    const pointerTarget = { x: 0, y: 0 };
    const handlePointer = (event: PointerEvent) => {
      pointerTarget.x = (event.clientX / window.innerWidth - 0.5) * 2;
      pointerTarget.y = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", handlePointer, { passive: true });

    const resize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", resize);

    const clock = new THREE.Clock();
    let frame = 0;
    const animate = () => {
      frame = window.requestAnimationFrame(animate);
      const elapsed = reduceMotion ? 0.75 : clock.getElapsedTime();
      const progress = progressRef.current;
      const signal = signalRef.current ? 1 : 0.28;

      pointer.x += (pointerTarget.x - pointer.x) * 0.035;
      pointer.y += (pointerTarget.y - pointer.y) * 0.035;

      const targetX = 1.55 - progress * 2.75 + Math.sin(progress * Math.PI) * 0.5;
      const targetY = 0.15 - progress * 0.42 + Math.sin(progress * Math.PI * 2) * 0.18;
      creature.position.x += (targetX + pointer.x * 0.22 - creature.position.x) * 0.035;
      creature.position.y += (targetY - pointer.y * 0.12 - creature.position.y) * 0.035;
      creature.rotation.y = elapsed * 0.12 + progress * 3.9 + pointer.x * 0.16;
      creature.rotation.x = -0.12 + Math.sin(elapsed * 0.32) * 0.035 + pointer.y * 0.08;
      creature.rotation.z = (progress - 0.5) * 0.12;

      const scale = 0.88 + Math.sin(progress * Math.PI) * 0.24;
      creature.scale.setScalar(scale);
      innerGlow.rotation.x = elapsed * 0.17 + progress * 1.5;
      innerGlow.rotation.y = elapsed * 0.24 + progress * 2.3;
      innerGlow.scale.y = 1.3 + Math.sin(elapsed * 0.9) * 0.08 * signal;
      nucleusMaterial.opacity = 0.54 + signal * 0.36 + Math.sin(elapsed * 1.5) * 0.08;
      bellMaterial.emissiveIntensity = 0.35 + signal * 0.9 + Math.sin(elapsed * 0.7) * 0.14;
      rim.scale.setScalar(1 + Math.sin(elapsed * 0.82) * 0.035 * signal);

      tentacleMeshes.forEach((mesh) => {
        mesh.rotation.z = Math.sin(elapsed * 0.44 + mesh.userData.phase) * 0.026;
        mesh.rotation.x = Math.cos(elapsed * 0.36 + mesh.userData.phase) * 0.018;
      });
      orbitals.forEach((orbital, index) => {
        orbital.rotation.z += reduceMotion ? 0 : 0.0007 * (index + 1);
        orbital.rotation.y += reduceMotion ? 0 : 0.00045 * (3 - index);
      });
      pings.forEach((ping) => {
        const phase = (elapsed * 0.16 + ping.userData.offset + progress * 0.2) % 1;
        const pingScale = 0.7 + phase * 0.85;
        ping.scale.setScalar(pingScale);
        (ping.material as THREE.MeshBasicMaterial).opacity =
          signal * Math.max(0, 0.2 * (1 - phase));
      });

      particles.rotation.y = progress * 0.65 + elapsed * 0.006;
      particles.position.y = -progress * 1.35;
      cyanLight.intensity = 8 + signal * 15;
      violetLight.intensity = 6 + progress * 16;
      coralLight.intensity = 3 + progress * 11;

      camera.position.x = pointer.x * 0.09;
      camera.position.y = -pointer.y * 0.07;
      camera.position.z = 7.2 - progress * 0.72;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("resize", resize);
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const material = mesh.material;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material?.dispose?.();
      });
      renderer.dispose();
      renderer.domElement.remove();
      host.classList.remove("scene-ready");
    };
  }, [hostRef, progressRef, signalRef]);

  return null;
}

function SignalBars({ count = 18 }: { count?: number }) {
  return (
    <span className="signal-bars" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <i
          key={index}
          style={{
            height: `${20 + ((index * 17) % 75)}%`,
            animationDelay: `${index * -0.11}s`,
          }}
        />
      ))}
    </span>
  );
}

export default function Home() {
  const sceneHostRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const signalRef = useRef(true);
  const [signalOn, setSignalOn] = useState(true);
  const [dive, setDive] = useState({ progress: 0, depth: 0, zone: 0 });

  useEffect(() => {
    signalRef.current = signalOn;
  }, [signalOn]);

  useEffect(() => {
    let scheduled = false;
    const update = () => {
      const scrollable = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const progress = Math.min(1, Math.max(0, window.scrollY / scrollable));
      progressRef.current = progress;
      document.documentElement.style.setProperty(
        "--dive-progress",
        progress.toFixed(4),
      );
      setDive({
        progress,
        depth: depthAt(progress),
        zone: activeZoneAt(progress),
      });
      scheduled = false;
    };
    const onScroll = () => {
      if (!scheduled) {
        scheduled = true;
        window.requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-visible");
        });
      },
      { rootMargin: "-12% 0px -12%", threshold: 0.15 },
    );
    document.querySelectorAll("[data-reveal]").forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="site-shell" data-zone={dive.zone}>
      <div className="scene-host" ref={sceneHostRef}>
        <div className="fallback-creature" aria-hidden="true">
          <span className="fallback-ring fallback-ring-a" />
          <span className="fallback-ring fallback-ring-b" />
          <span className="fallback-core" />
        </div>
      </div>
      <BiolumeScene
        hostRef={sceneHostRef}
        progressRef={progressRef}
        signalRef={signalRef}
      />

      <div className="ocean-atmosphere" aria-hidden="true" />
      <div className="ocean-grid" aria-hidden="true" />
      <div className="ocean-grain" aria-hidden="true" />

      <header className="site-header">
        <a className="brand" href="#surface" aria-label="HADAL 09 — return to surface">
          <span>HADAL</span>
          <em>09</em>
        </a>
        <p className="expedition-meta">
          <span>ACOUSTIC EXPEDITION</span>
          SOUTH PACIFIC GYRE · 24°S 129°W
        </p>
        <nav className="zone-nav" aria-label="Dive zones">
          {depthStops.map((stop, index) => (
            <a
              key={stop.id}
              href={`#${stop.id}`}
              aria-label={`${stop.label}, ${stop.depth} metres`}
              aria-current={dive.zone === index ? "location" : undefined}
            >
              {String(index).padStart(2, "0")}
            </a>
          ))}
        </nav>
        <button
          className="signal-toggle"
          type="button"
          aria-pressed={signalOn}
          onClick={() => setSignalOn((value) => !value)}
        >
          <span className="signal-dot" />
          SIGNAL {signalOn ? "LIVE" : "QUIET"}
        </button>
      </header>

      <aside className="depth-rail" aria-label="Current descent depth">
        <div className="depth-current" aria-live="polite">
          <span>DEPTH</span>
          <strong>{dive.depth.toLocaleString("en-US").padStart(5, "0")}</strong>
          <small>METRES</small>
        </div>
        <div className="rail-track" aria-hidden="true">
          <span
            className="rail-fill"
            style={{ height: `${Math.max(1, dive.progress * 100)}%` }}
          />
        </div>
        <ol>
          {depthStops.map((stop, index) => (
            <li key={stop.id} className={dive.zone === index ? "is-active" : ""}>
              <a href={`#${stop.id}`}>
                <span>{String(stop.depth).padStart(4, "0")}m</span>
                <small>{stop.label}</small>
              </a>
            </li>
          ))}
        </ol>
      </aside>

      <main>
        <section className="dive-section hero-section" id="surface">
          <div className="hero-copy">
            <p className="eyebrow" data-reveal>
              FIELD LOG 09 / THE LIVING FREQUENCIES
            </p>
            <h1 data-reveal>
              The ocean
              <span>is not silent.</span>
            </h1>
            <p className="hero-intro" data-reveal>
              A descent through pressure, darkness, and the living frequencies
              below sunlight.
            </p>
            <a className="descent-link" href="#twilight" data-reveal>
              <span className="descent-icon" aria-hidden="true">↓</span>
              <span>
                <small>SCROLL TO</small>
                BEGIN THE DESCENT
              </span>
            </a>
          </div>
          <div className="surface-record" data-reveal>
            <div>
              <span>HYDROPHONE A</span>
              <strong>31.4 HZ</strong>
            </div>
            <SignalBars />
            <p>UNCLASSIFIED SIGNAL<br />PULSE INTERVAL 04.7 SEC</p>
          </div>
          <p className="scroll-note">MOVE SLOWLY · THE FIELD IS LISTENING</p>
        </section>

        <section className="dive-section content-section twilight-section" id="twilight">
          <div className="zone-copy zone-copy-right" data-reveal>
            <p className="zone-label"><span>01</span> TWILIGHT ZONE / 200 M</p>
            <h2>Light leaves.<br /><em>Life answers.</em></h2>
            <p>
              Our first hydrophone wakes at the blue threshold. The signal is
              sparse, deliberate, and moving east against the current.
            </p>
          </div>
          <article className="observation-card observation-left" data-reveal>
            <header><span>OBSERVATION 01</span><span>00:17:08</span></header>
            <SignalBars count={26} />
            <dl>
              <div><dt>RETURN</dt><dd>17.4 HZ</dd></div>
              <div><dt>RANGE</dt><dd>0.82 KM</dd></div>
              <div><dt>SOURCE</dt><dd>UNCLASSIFIED</dd></div>
            </dl>
          </article>
        </section>

        <section className="dive-section content-section midnight-section" id="midnight">
          <div className="zone-copy zone-copy-left" data-reveal>
            <p className="zone-label"><span>02</span> MIDNIGHT ZONE / 1,000 M</p>
            <h2>Down here, light<br />is a <em>language.</em></h2>
            <p>
              Every flash is a sentence: lure, warning, disguise, invitation.
              We record the grammar without pretending to translate it.
            </p>
          </div>
          <div className="specimen-note" data-reveal>
            <span>SPECIMEN / VISUAL ONLY</span>
            <strong>09—β</strong>
            <p>TRANSLUCENT BELL<br />CYAN RETURN<br />NO TAXON ASSIGNED</p>
          </div>
        </section>

        <section className="dive-section content-section abyssal-section" id="abyssal">
          <div className="zone-copy zone-copy-right" data-reveal>
            <p className="zone-label"><span>03</span> ABYSSAL ZONE / 4,000 M</p>
            <h2>Pressure makes<br /><em>architects.</em></h2>
            <p>
              The body becomes a negotiation with the water around it. No hard
              edge. No wasted motion. Only structures that know how to yield.
            </p>
          </div>
          <article className="pressure-log" data-reveal>
            <p>FIELD CONDITION</p>
            <strong>408<span>BAR</span></strong>
            <div className="pressure-line"><span /></div>
            <dl>
              <div><dt>TEMP</dt><dd>2.1°C</dd></div>
              <div><dt>LIGHT</dt><dd>0 LUX</dd></div>
              <div><dt>CONTACT</dt><dd>STABLE</dd></div>
            </dl>
          </article>
        </section>

        <section className="dive-section content-section hadal-section" id="hadal">
          <div className="hadal-copy" data-reveal>
            <p className="zone-label"><span>04</span> HADAL ZONE / 6,000 M</p>
            <h2>What listens<br /><em>back?</em></h2>
            <p>
              At the edge of the trench, the water answers our ping with a
              rhythm we did not send.
            </p>
          </div>
          <div className="final-return" data-reveal>
            <span>RETURN 09—X</span>
            <SignalBars count={34} />
            <p>ORIGIN UNKNOWN · BEARING 117° · REPEATING</p>
          </div>
        </section>

        <section className="dive-section closing-section" id="manifesto">
          <div className="closing-copy" data-reveal>
            <p className="eyebrow">THE LISTENING DOES NOT END HERE</p>
            <h2>Protect what we have<br />barely begun to <em>hear.</em></h2>
            <p>
              HADAL 09 is a speculative expedition for a very real idea: the
              deep ocean is not empty space. It is habitat, memory, and signal.
            </p>
            <a className="surface-link" href="#surface">
              RETURN TO SURFACE <span aria-hidden="true">↑</span>
            </a>
          </div>
          <footer>
            <a className="brand" href="#surface"><span>HADAL</span><em>09</em></a>
            <p>AN INTERACTIVE DEEP-OCEAN FIELD NOTE</p>
            <p>© 2026 / SIGNAL PRESERVED</p>
          </footer>
        </section>
      </main>
    </div>
  );
}
