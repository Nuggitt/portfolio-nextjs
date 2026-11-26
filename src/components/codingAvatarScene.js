"use client";

// Stylized 3D avatar of Philip coding at a desk. Built entirely from
// primitives + canvas textures (no external models, fonts or HDRs).

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";

const C = {
  skin: "#e9b38f",
  hair: "#8b6a47",
  glasses: "#18181b",
  hoodie: "#5b5bd6",
  hoodieDark: "#4646b8",
  pants: "#27272a",
  shoes: "#f4f4f5",
  desk: "#b88a5e",
  deskLegs: "#3f3f46",
  laptop: "#d4d4d8",
  laptopDark: "#3f3f46",
  chair: "#27272a",
  mug: "#8b5cf6",
  pot: "#e7e5e4",
  leaf: "#22c55e",
};

const CODE = [
  "public async Task<Order> PlaceOrder(",
  "    CheckoutDto dto)",
  "{",
  "    var order = await _orders",
  "        .CreateAsync(dto);",
  "",
  "    await _mobilePay.Reserve(order);",
  "    return order;",
  "}",
];
const CODE_CHARS = CODE.join("\n").length;
const KEYWORDS = new Set(["public", "async", "await", "var", "return"]);
const TYPES = new Set(["Task", "Order", "CheckoutDto"]);

/* ------------------------------------------------------------------ */
/* Canvas textures                                                     */
/* ------------------------------------------------------------------ */

function drawCode(ctx, w, h, visibleChars, showCursor) {
  ctx.fillStyle = "#0d0f1a";
  ctx.fillRect(0, 0, w, h);
  // window chrome
  ctx.fillStyle = "#161a2b";
  ctx.fillRect(0, 0, w, 44);
  ["#f87171", "#fbbf24", "#34d399"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(26 + i * 24, 22, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#64748b";
  ctx.font = "500 18px ui-monospace, Menlo, Consolas, monospace";
  ctx.fillText("OrderService.cs", 110, 28);

  ctx.font = "500 22px ui-monospace, Menlo, Consolas, monospace";
  const lineH = 34;
  let remaining = visibleChars;
  let cursorX = 56;
  let cursorY = 84;
  CODE.forEach((line, row) => {
    if (remaining < 0) return;
    const y = 84 + row * lineH;
    ctx.fillStyle = "#3b4261";
    ctx.fillText(String(row + 1).padStart(2, " "), 14, y);
    const text = line.slice(0, Math.max(0, remaining));
    let x = 56;
    for (const tok of text.split(/(\W)/)) {
      if (!tok) continue;
      ctx.fillStyle = KEYWORDS.has(tok)
        ? "#c084fc"
        : TYPES.has(tok)
          ? "#67e8f9"
          : /^_/.test(tok) || tok === "dto" || tok === "order"
            ? "#fcd34d"
            : /[(){};.<>,]/.test(tok)
              ? "#94a3b8"
              : "#e2e8f0";
      ctx.fillText(tok, x, y);
      x += ctx.measureText(tok).width;
    }
    if (remaining <= line.length) {
      cursorX = x;
      cursorY = y;
    }
    remaining -= line.length + 1;
  });
  if (showCursor) {
    ctx.fillStyle = "#818cf8";
    ctx.fillRect(cursorX + 2, cursorY - 20, 11, 26);
  }
}

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function createBadgeCanvas() {
  const canvas = createCanvas(256, 256);
  const ctx = canvas.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, "#6366f1");
  g.addColorStop(0.55, "#8b5cf6");
  g.addColorStop(1, "#38bdf8");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 96px ui-monospace, Menlo, Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("</>", 128, 134);
  return canvas;
}

/** Unlit material showing C# being typed (and re-typed) in an editor. */
function CodeScreenMaterial({ animated }) {
  const [canvas] = useState(() => createCanvas(640, 400));
  const texture = useRef(null);
  const state = useRef({ chars: animated ? 0 : CODE_CHARS, last: -1, hold: 0 });

  useEffect(() => {
    drawCode(canvas.getContext("2d"), canvas.width, canvas.height, state.current.chars, true);
    if (texture.current) texture.current.needsUpdate = true;
  }, [canvas]);

  useFrame((_, delta) => {
    if (!animated || !texture.current) return;
    const s = state.current;
    if (s.chars >= CODE_CHARS) {
      s.hold += delta;
      if (s.hold > 2.5) {
        s.chars = 0;
        s.hold = 0;
      }
    } else {
      s.chars = Math.min(CODE_CHARS, s.chars + delta * 22);
    }
    const shown = Math.floor(s.chars);
    const blink = Math.floor(performance.now() / 450) % 2 === 0;
    const key = shown * 2 + (blink ? 1 : 0);
    if (key !== s.last) {
      s.last = key;
      drawCode(canvas.getContext("2d"), canvas.width, canvas.height, shown, blink);
      texture.current.needsUpdate = true;
    }
  });

  return (
    <meshBasicMaterial toneMapped={false}>
      <canvasTexture
        ref={texture}
        attach="map"
        args={[canvas]}
        colorSpace={THREE.SRGBColorSpace}
        anisotropy={4}
      />
    </meshBasicMaterial>
  );
}

function BadgeMaterial() {
  const [canvas] = useState(createBadgeCanvas);
  return (
    <meshBasicMaterial toneMapped={false}>
      <canvasTexture attach="map" args={[canvas]} colorSpace={THREE.SRGBColorSpace} />
    </meshBasicMaterial>
  );
}

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

const UP = new THREE.Vector3(0, 1, 0);

/** Capsule spanning two points (relative to parent). Static, so plain math per render is fine. */
function Limb({ from, to, radius, color }) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = b.clone().sub(a);
  const length = dir.length();
  const position = a.add(b).multiplyScalar(0.5);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  return (
    <mesh position={position} quaternion={quaternion} castShadow>
      <capsuleGeometry args={[radius, length, 6, 14]} />
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
  );
}

function Box({ args, color, roughness = 0.6, metalness = 0, ...props }) {
  return (
    <mesh castShadow receiveShadow {...props}>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Avatar                                                              */
/* ------------------------------------------------------------------ */

function Head() {
  return (
    <group>
      {/* face */}
      <mesh castShadow>
        <sphereGeometry args={[0.24, 40, 40]} />
        <meshStandardMaterial color={C.skin} roughness={0.75} />
      </mesh>
      {/* ears */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.235, -0.01, -0.01]} scale={[0.5, 1, 0.8]}>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshStandardMaterial color={C.skin} roughness={0.75} />
        </mesh>
      ))}
      {/* hair: cap (covers back of head) + side volume + fringe */}
      <mesh position={[0, 0.03, -0.02]} rotation={[-0.5, 0, 0]} castShadow>
        <sphereGeometry args={[0.258, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
        <meshStandardMaterial color={C.hair} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.2, 0.1, -0.04]} rotation={[0, 0, s * 0.35]} scale={[0.55, 0.9, 1]}>
          <sphereGeometry args={[0.13, 20, 16]} />
          <meshStandardMaterial color={C.hair} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0.02, 0.17, 0.15]} rotation={[0.5, 0, -0.25]} scale={[1.6, 0.55, 0.9]}>
        <sphereGeometry args={[0.08, 20, 16]} />
        <meshStandardMaterial color={C.hair} roughness={0.9} />
      </mesh>
      {/* eyebrows */}
      {[-1, 1].map((s) => (
        <Box
          key={s}
          args={[0.07, 0.014, 0.02]}
          position={[s * 0.085, 0.085, 0.225]}
          rotation={[0, 0, s * -0.12]}
          color={C.hair}
        />
      ))}
      {/* eyes */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.085, 0.025, 0.222]}>
          <sphereGeometry args={[0.022, 16, 16]} />
          <meshStandardMaterial color="#1c1917" roughness={0.3} />
        </mesh>
      ))}
      {/* nose */}
      <mesh position={[0, -0.025, 0.24]}>
        <sphereGeometry args={[0.028, 16, 16]} />
        <meshStandardMaterial color="#e9b48f" roughness={0.8} />
      </mesh>
      {/* smile */}
      <mesh position={[0, -0.085, 0.215]} rotation={[0.15, 0, Math.PI]}>
        <torusGeometry args={[0.045, 0.008, 8, 24, Math.PI * 0.8]} />
        <meshStandardMaterial color="#9a3412" roughness={0.6} />
      </mesh>
      {/* glasses */}
      <group position={[0, 0.025, 0.245]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.088, 0, 0]} scale={[1.2, 0.9, 1]}>
            <torusGeometry args={[0.055, 0.009, 10, 32]} />
            <meshStandardMaterial color={C.glasses} roughness={0.3} metalness={0.4} />
          </mesh>
        ))}
        <Box args={[0.045, 0.01, 0.01]} position={[0, 0.01, 0]} color={C.glasses} />
        {[-1, 1].map((s) => (
          <Box
            key={s}
            args={[0.01, 0.01, 0.2]}
            position={[s * 0.16, 0.01, -0.1]}
            color={C.glasses}
          />
        ))}
      </group>
    </group>
  );
}

function Arm({ side, refCb }) {
  // Shoulder pivot; the whole arm bobs a little to fake typing.
  const s = side;
  return (
    <group ref={refCb} position={[s * 0.29, 1.07, -0.1]}>
      <Limb from={[0, 0, 0]} to={[s * 0.06, -0.24, 0.22]} radius={0.075} color={C.hoodie} />
      <Limb
        from={[s * 0.06, -0.24, 0.22]}
        to={[s * -0.13, -0.26, 0.56]}
        radius={0.065}
        color={C.hoodie}
      />
      <mesh position={[s * -0.15, -0.265, 0.62]} scale={[1, 0.6, 1.2]} castShadow>
        <sphereGeometry args={[0.055, 20, 16]} />
        <meshStandardMaterial color={C.skin} roughness={0.75} />
      </mesh>
    </group>
  );
}

function Avatar({ animated }) {
  const head = useRef();
  const torso = useRef();
  const arms = useRef([]);

  useFrame(({ clock }) => {
    if (!animated) return;
    const t = clock.elapsedTime;
    const burst = Math.sin(t * 0.7) > -0.6 ? 1 : 0.15; // short typing pauses
    arms.current.forEach((arm, i) => {
      if (arm) arm.rotation.x = Math.sin(t * 16 + i * 1.9) * 0.035 * burst;
    });
    if (head.current) {
      head.current.rotation.y = Math.sin(t * 0.45) * 0.18;
      head.current.rotation.x = 0.1 + Math.sin(t * 0.9) * 0.03;
    }
    if (torso.current) torso.current.scale.y = 1 + Math.sin(t * 1.6) * 0.012;
  });

  return (
    <group>
      {/* legs */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Limb from={[s * 0.12, 0.6, -0.08]} to={[s * 0.14, 0.6, 0.32]} radius={0.085} color={C.pants} />
          <Limb from={[s * 0.14, 0.6, 0.32]} to={[s * 0.14, 0.12, 0.36]} radius={0.075} color={C.pants} />
          <Box args={[0.13, 0.08, 0.24]} position={[s * 0.14, 0.04, 0.42]} color={C.shoes} />
        </group>
      ))}

      {/* torso (hoodie) */}
      <group ref={torso} position={[0, 0.62, -0.12]}>
        <mesh position={[0, 0.3, 0]} rotation={[0.14, 0, 0]} scale={[1.18, 1, 0.82]} castShadow>
          <capsuleGeometry args={[0.24, 0.3, 8, 24]} />
          <meshStandardMaterial color={C.hoodie} roughness={0.8} />
        </mesh>
        {/* hood around neck */}
        <mesh position={[0, 0.6, -0.04]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
          <torusGeometry args={[0.15, 0.055, 12, 28]} />
          <meshStandardMaterial color={C.hoodieDark} roughness={0.85} />
        </mesh>
        {/* hoodie strings */}
        {[-1, 1].map((s) => (
          <Box key={s} args={[0.012, 0.12, 0.012]} position={[s * 0.05, 0.47, 0.2]} rotation={[0.2, 0, 0]} color="#e0e7ff" />
        ))}
      </group>

      {/* head */}
      <group ref={head} position={[0, 1.4, 0]}>
        <Head />
      </group>

      <Arm side={-1} refCb={(el) => (arms.current[0] = el)} />
      <Arm side={1} refCb={(el) => (arms.current[1] = el)} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Furniture / props                                                   */
/* ------------------------------------------------------------------ */

function Chair() {
  return (
    <group position={[0, 0, -0.18]}>
      <RoundedBox args={[0.6, 0.08, 0.55]} radius={0.03} position={[0, 0.52, 0]} castShadow>
        <meshStandardMaterial color={C.chair} roughness={0.8} />
      </RoundedBox>
      <RoundedBox args={[0.58, 0.7, 0.07]} radius={0.03} position={[0, 0.92, -0.3]} rotation={[-0.12, 0, 0]} castShadow>
        <meshStandardMaterial color={C.chair} roughness={0.8} />
      </RoundedBox>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.46, 12]} />
        <meshStandardMaterial color="#52525b" metalness={0.6} roughness={0.3} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <Box
          key={i}
          args={[0.03, 0.03, 0.3]}
          position={[Math.sin((i / 5) * Math.PI * 2) * 0.15, 0.04, Math.cos((i / 5) * Math.PI * 2) * 0.15]}
          rotation={[0, (i / 5) * Math.PI * 2, 0]}
          color="#52525b"
        />
      ))}
    </group>
  );
}

function Desk() {
  return (
    <group position={[0, 0, 0.62]}>
      <RoundedBox args={[1.7, 0.06, 0.82]} radius={0.02} position={[0, 0.75, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={C.desk} roughness={0.55} />
      </RoundedBox>
      {[
        [-0.78, -0.34],
        [0.78, -0.34],
        [-0.78, 0.34],
        [0.78, 0.34],
      ].map(([x, z]) => (
        <Box key={`${x}${z}`} args={[0.05, 0.72, 0.05]} position={[x, 0.36, z]} color={C.deskLegs} />
      ))}
    </group>
  );
}

function Laptop() {
  return (
    <group position={[0, 0.78, 0.62]}>
      {/* base + keyboard */}
      <Box args={[0.64, 0.025, 0.42]} position={[0, 0.0125, 0]} color={C.laptop} roughness={0.4} />
      <Box args={[0.54, 0.004, 0.2]} position={[0, 0.026, -0.04]} color={C.laptopDark} />
      {/* hinge at back edge, screen tilted back toward the avatar */}
      <group position={[0, 0.025, 0.21]} rotation={[0.28, Math.PI, 0]}>
        <Box args={[0.64, 0.42, 0.02]} position={[0, 0.21, 0]} color={C.laptop} roughness={0.4} />
        {/* glowing display (faces the avatar) */}
        <mesh position={[0, 0.215, 0.0105]}>
          <planeGeometry args={[0.58, 0.36]} />
          <meshBasicMaterial color="#a5b4fc" toneMapped={false} />
        </mesh>
        {/* logo on the lid (faces the camera) */}
        <mesh position={[0, 0.22, -0.0105]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.035, 32]} />
          <meshBasicMaterial color="#818cf8" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Props() {
  return (
    <group>
      {/* mug */}
      <group position={[0.6, 0.78, 0.45]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.045, 0.12, 24]} />
          <meshStandardMaterial color={C.mug} roughness={0.4} />
        </mesh>
        <mesh position={[0.055, 0.065, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.03, 0.01, 8, 16]} />
          <meshStandardMaterial color={C.mug} roughness={0.4} />
        </mesh>
      </group>
      {/* plant */}
      <group position={[-0.66, 0.78, 0.82]}>
        <mesh position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.055, 0.14, 20]} />
          <meshStandardMaterial color={C.pot} roughness={0.7} />
        </mesh>
        {[
          [0, 0.22, 0, 0.09],
          [0.06, 0.18, 0.03, 0.07],
          [-0.06, 0.19, -0.02, 0.07],
          [0.01, 0.29, 0.02, 0.06],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial color={C.leaf} roughness={0.7} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function CodePanel({ animated }) {
  return (
    <Float speed={animated ? 1.6 : 0} rotationIntensity={0.25} floatIntensity={0.5}>
      <group position={[-0.92, 1.8, 0.1]} rotation={[0, 0.5, 0]}>
        <RoundedBox args={[1.02, 0.66, 0.03]} radius={0.03}>
          <meshStandardMaterial color="#1e1b4b" roughness={0.4} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0155]}>
          <planeGeometry args={[0.96, 0.6]} />
          <CodeScreenMaterial animated={animated} />
        </mesh>
      </group>
    </Float>
  );
}

function Badge({ animated }) {
  return (
    <Float speed={animated ? 2.2 : 0} rotationIntensity={0.6} floatIntensity={0.8}>
      <group position={[0.9, 1.95, 0]} rotation={[0, -0.45, 0.08]}>
        <RoundedBox args={[0.34, 0.34, 0.04]} radius={0.06}>
          <meshStandardMaterial color="#6366f1" roughness={0.3} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0205]}>
          <planeGeometry args={[0.3, 0.3]} />
          <BadgeMaterial />
        </mesh>
      </group>
    </Float>
  );
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

function Rig({ animated, children }) {
  const group = useRef();
  useFrame(({ pointer }, delta) => {
    if (!group.current) return;
    const targetY = -0.5 + (animated ? pointer.x * 0.25 : 0);
    const targetX = animated ? -pointer.y * 0.05 : 0;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, targetY, 3, delta);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, targetX, 3, delta);
  });
  return (
    <group ref={group} rotation={[0, -0.5, 0]}>
      {children}
    </group>
  );
}

export default function CodingAvatarScene({ active = true, reducedMotion = false }) {
  const animated = !reducedMotion;
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      frameloop={active ? (animated ? "always" : "demand") : "never"}
      camera={{ position: [0, 1.65, 4.95], fov: 33 }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ camera }) => camera.lookAt(0, 1.05, 0.2)}
    >
      <hemisphereLight args={["#e0e7ff", "#312e81", 0.75]} />
      <directionalLight
        position={[3, 5, 4]}
        intensity={1.8}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-2}
      />
      <directionalLight position={[-3, 2.5, -3]} intensity={1.1} color="#a78bfa" />
      {/* screen glow on the face */}
      <pointLight position={[0, 1.2, 0.5]} intensity={0.7} distance={1.4} color="#a5b4fc" />

      <Rig animated={animated}>
        <Chair />
        <Avatar animated={animated} />
        <Desk />
        <Laptop />
        <Props />
        <CodePanel animated={animated} />
        <Badge animated={animated} />
        <Sparkles
          count={animated ? 40 : 0}
          scale={[3.2, 2.4, 2]}
          position={[0, 1.4, 0]}
          size={2.5}
          speed={0.35}
          color="#a5b4fc"
        />
      </Rig>

      <ContactShadows position={[0, 0, 0]} opacity={0.45} scale={6} blur={2.4} far={2} />
    </Canvas>
  );
}
