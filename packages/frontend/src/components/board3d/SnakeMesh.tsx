import { useMemo } from 'react';
import * as THREE from 'three';

import { cellToWorld } from './BoardTiles';

interface SnakeMeshProps {
  start: number;
  end: number;
}

const SNAKE_COLOR = '#ef4444';
const SNAKE_RADIUS = 0.06;
const TUBE_SEGMENTS = 64;
const RADIAL_SEGMENTS = 8;
const Y_OFFSET = 0.15;

export function SnakeMesh({ start, end }: SnakeMeshProps) {
  const tubeGeometry = useMemo(() => {
    const [sx, , sz] = cellToWorld(start);
    const [ex, , ez] = cellToWorld(end);

    const startVec = new THREE.Vector3(sx, Y_OFFSET, sz);
    const endVec = new THREE.Vector3(ex, Y_OFFSET, ez);

    const direction = new THREE.Vector3().subVectors(endVec, startVec);
    const length = direction.length();
    const perp = new THREE.Vector3(-direction.z, 0, direction.x).normalize();

    // Build wavy path with control points
    const segments = 6;
    const waveAmplitude = Math.min(0.3, length / 6);
    const points: THREE.Vector3[] = [startVec.clone()];

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const base = startVec.clone().lerp(endVec, t);
      const wave = (i % 2 === 0 ? 1 : -1) * waveAmplitude;
      base.add(perp.clone().multiplyScalar(wave));
      // Add slight Y variation for a more organic look
      base.y += Math.sin(t * Math.PI) * 0.05;
      points.push(base);
    }

    points.push(endVec.clone());

    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, TUBE_SEGMENTS, SNAKE_RADIUS, RADIAL_SEGMENTS, false);
  }, [start, end]);

  // Snake head position for the sphere
  const headPosition = useMemo(() => {
    const [sx, , sz] = cellToWorld(start);
    return [sx, Y_OFFSET, sz] as [number, number, number];
  }, [start]);

  return (
    <group>
      {/* Snake body */}
      <mesh geometry={tubeGeometry}>
        <meshStandardMaterial color={SNAKE_COLOR} roughness={0.4} />
      </mesh>

      {/* Snake head */}
      <mesh position={headPosition}>
        <sphereGeometry args={[SNAKE_RADIUS * 1.6, 12, 12]} />
        <meshStandardMaterial color={SNAKE_COLOR} roughness={0.3} />
      </mesh>
    </group>
  );
}
