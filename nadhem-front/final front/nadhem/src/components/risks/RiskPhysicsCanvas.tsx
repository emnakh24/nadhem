import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { BallCollider, CuboidCollider, Physics, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { CanvasTexture, type OrthographicCamera } from "three";
import type { Risque } from "@/api/types";
import { VIEW_W, radiusFor, spawnPositions, type ScenePalette } from "./physics";

interface Props {
  risques: Risque[];
  selectedId: number | null;
  onPick: (id: number) => void;
  /** Incrémenté pour secouer la scène. */
  shakeTick: number;
  /** Faux quand l'onglet du navigateur est caché : physique et rendu s'arrêtent. */
  visible: boolean;
  palette: ScenePalette;
}

function FitCamera() {
  const width = useThree((s) => s.size.width);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const cam = camera as OrthographicCamera;
    cam.zoom = width / VIEW_W;
    cam.position.set(0, 0, 20);
    cam.updateProjectionMatrix();
  }, [width, camera]);
  return null;
}

const labelCache = new Map<string, CanvasTexture>();
/** Pastille du score (texture 2D) : un sprite fait toujours face à la caméra, même quand la bille roule. */
function labelTexture(text: string, color: string): CanvasTexture {
  const key = `${text}|${color}`;
  const hit = labelCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = color;
    ctx.font = "700 84px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 64, 70);
  }
  const tex = new CanvasTexture(c);
  labelCache.set(key, tex);
  return tex;
}

function Bille({
  risque,
  position,
  palette,
  selected,
  onPick,
  register,
}: {
  risque: Risque;
  position: [number, number, number];
  palette: ScenePalette;
  selected: boolean;
  onPick: (id: number) => void;
  register: (id: number, body: RapierRigidBody | null) => void;
}) {
  const ref = useRef<RapierRigidBody>(null);
  const r = radiusFor(risque.score);
  const color = palette[risque.niveau];
  const inactif = risque.statut === "TRAITE" || risque.statut === "CLOS";
  const tex = useMemo(() => labelTexture(String(risque.score), palette.text), [risque.score, palette.text]);

  useEffect(() => {
    register(risque.id, ref.current);
    return () => register(risque.id, null);
  }, [register, risque.id]);

  return (
    <RigidBody
      ref={ref}
      position={position}
      colliders={false}
      enabledTranslations={[true, true, false]}
      enabledRotations={[false, false, true]}
      linearDamping={0.12}
      angularDamping={0.5}
    >
      <BallCollider args={[r]} density={Math.max(1, risque.score)} restitution={0.35} friction={0.6} />
      <mesh
        scale={selected ? 1.08 : 1}
        onClick={(e) => {
          e.stopPropagation();
          onPick(risque.id);
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <sphereGeometry args={[r, 32, 24]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.05} transparent={inactif} opacity={inactif ? 0.5 : 1} emissive={color} emissiveIntensity={selected ? 0.35 : 0} />
        <sprite scale={[r * 1.5, r * 1.5, 1]}>
          <spriteMaterial map={tex} depthTest={false} transparent />
        </sprite>
        {selected && (
          <mesh>
            <ringGeometry args={[r * 1.12, r * 1.24, 48]} />
            <meshBasicMaterial color={palette.ring} />
          </mesh>
        )}
      </mesh>
    </RigidBody>
  );
}

function Monde({ risques, selectedId, onPick, shakeTick, palette }: Omit<Props, "visible">) {
  const bodies = useRef(new Map<number, RapierRigidBody>());
  // Positions de départ figées au montage (la scène est remontée quand l'ensemble des risques change)
  const [spawn] = useState(() => spawnPositions(risques));
  const register = useMemo(
    () => (id: number, body: RapierRigidBody | null) => {
      if (body) bodies.current.set(id, body);
      else bodies.current.delete(id);
    },
    [],
  );

  // Secousse : impulsion proportionnelle à la masse, pour que tout le monde saute à peu près pareil
  useEffect(() => {
    if (shakeTick === 0) return;
    bodies.current.forEach((b) => {
      const m = b.mass();
      b.applyImpulse({ x: (Math.random() - 0.5) * m * 2.4, y: m * (5 + Math.random() * 4), z: 0 }, true);
      b.applyTorqueImpulse({ x: 0, y: 0, z: (Math.random() - 0.5) * m * 0.6 }, true);
    });
  }, [shakeTick]);

  // Sélection (clic ou liste clavier) : petit saut pour repérer la bille
  useEffect(() => {
    if (selectedId === null) return;
    const b = bodies.current.get(selectedId);
    if (b) b.applyImpulse({ x: 0, y: b.mass() * 6, z: 0 }, true);
  }, [selectedId]);

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[6.6, 0.5, 2]} position={[0, -4.5, 0]} friction={0.8} />
        {[-6.2, -2, 2, 6.2].map((x) => (
          <CuboidCollider key={x} args={[0.2, 14, 2]} position={[x, 9, 0]} />
        ))}
        <CuboidCollider args={[6.6, 0.5, 2]} position={[0, 24, 0]} />
      </RigidBody>
      {risques.map((r) => (
        <Bille key={r.id} risque={r} position={spawn.get(r.id) ?? [0, 5, 0]} palette={palette} selected={r.id === selectedId} onPick={onPick} register={register} />
      ))}
    </>
  );
}

/** Scène physique des risques. Chargée à la demande (three, drei et Rapier ne pèsent rien dans le chargement initial). */
export default function RiskPhysicsCanvas({ visible, ...scene }: Props) {
  return (
    <Canvas orthographic dpr={[1, 1.5]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 0, 20], near: 0.1, far: 80, zoom: 60 }} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}>
      <FitCamera />
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 6, 10]} intensity={1.9} />
      <Physics gravity={[0, -12, 0]} paused={!visible}>
        <Monde {...scene} />
      </Physics>
    </Canvas>
  );
}
