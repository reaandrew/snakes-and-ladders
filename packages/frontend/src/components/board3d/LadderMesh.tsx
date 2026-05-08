import { useMemo } from 'react';
import * as THREE from 'three';

import { cellToWorld } from './BoardTiles';

interface LadderMeshProps {
  start: number;
  end: number;
}

const LADDER_COLOR = '#22c55e';
const RAIL_RADIUS = 0.03;
const RUNG_RADIUS = 0.02;
const RAIL_OFFSET = 0.12;
const Y_OFFSET = 0.15;
const UP = new THREE.Vector3(0, 1, 0);

export function LadderMesh({ start, end }: LadderMeshProps) {
  const { rails, rungs } = useMemo(() => {
    const [sx, , sz] = cellToWorld(start);
    const [ex, , ez] = cellToWorld(end);

    const startVec = new THREE.Vector3(sx, Y_OFFSET, sz);
    const endVec = new THREE.Vector3(ex, Y_OFFSET, ez);

    const direction = new THREE.Vector3().subVectors(endVec, startVec);
    const length = direction.length();
    const dirNorm = direction.clone().normalize();

    // Perpendicular direction for rail offset (in xz plane)
    const perpNorm = new THREE.Vector3(-dirNorm.z, 0, dirNorm.x);
    const perp = perpNorm.clone().multiplyScalar(RAIL_OFFSET);

    // Quaternion-based orientation avoids Euler-angle ambiguity
    const railQuat = new THREE.Quaternion().setFromUnitVectors(UP, dirNorm);
    const rungQuat = new THREE.Quaternion().setFromUnitVectors(UP, perpNorm);

    // Build rails (one on each side of the ladder center line)
    const railData = [perp.clone(), perp.clone().negate()].map((offset) => {
      const railStart = startVec.clone().add(offset);
      const railEnd = endVec.clone().add(offset);
      const railMid = new THREE.Vector3().addVectors(railStart, railEnd).multiplyScalar(0.5);
      const railLength = railStart.distanceTo(railEnd);

      return {
        position: railMid.toArray() as [number, number, number],
        length: railLength,
        quaternion: [railQuat.x, railQuat.y, railQuat.z, railQuat.w] as [
          number,
          number,
          number,
          number,
        ],
      };
    });

    // Build rungs connecting the two rails
    const numRungs = Math.max(3, Math.floor(length / 0.4));
    const rungData: {
      position: [number, number, number];
      quaternion: [number, number, number, number];
    }[] = [];
    for (let i = 1; i < numRungs; i++) {
      const t = i / numRungs;
      const pos = startVec.clone().lerp(endVec, t);
      rungData.push({
        position: pos.toArray() as [number, number, number],
        quaternion: [rungQuat.x, rungQuat.y, rungQuat.z, rungQuat.w],
      });
    }

    return { rails: railData, rungs: rungData };
  }, [start, end]);

  return (
    <group>
      {/* Rails */}
      {rails.map((rail, i) => (
        <mesh key={`rail-${i}`} position={rail.position} quaternion={rail.quaternion}>
          <cylinderGeometry args={[RAIL_RADIUS, RAIL_RADIUS, rail.length, 8]} />
          <meshStandardMaterial color={LADDER_COLOR} />
        </mesh>
      ))}

      {/* Rungs */}
      {rungs.map((rung, i) => (
        <mesh key={`rung-${i}`} position={rung.position} quaternion={rung.quaternion}>
          <cylinderGeometry args={[RUNG_RADIUS, RUNG_RADIUS, RAIL_OFFSET * 2, 8]} />
          <meshStandardMaterial color={LADDER_COLOR} />
        </mesh>
      ))}
    </group>
  );
}
