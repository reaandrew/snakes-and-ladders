import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { Player } from '@snakes-and-ladders/shared';
import { useRef } from 'react';
import * as THREE from 'three';

import { cellToWorld } from './BoardTiles';

interface PlayerPieceProps {
  player: Player;
  index: number;
  totalAtSameCell: number;
  offsetIndex: number;
}

const PIECE_RADIUS = 0.14;
const PIECE_HEIGHT = 0.3;
const Y_BASE = 0.15;
const OFFSET_SPACING = 0.25;
const BASE_SPEED = 5; // cells per second for a normal dice roll (1-6 cells)
const HOP_HEIGHT = 0.15; // peak of the hop arc above the base Y

function cellToPosition(cell: number): THREE.Vector3 {
  const [x, , z] = cellToWorld(cell);
  return new THREE.Vector3(x, Y_BASE + PIECE_HEIGHT / 2, z);
}

export function PlayerPiece({ player, index, totalAtSameCell, offsetIndex }: PlayerPieceProps) {
  const groupRef = useRef<THREE.Group>(null);
  const prevPositionRef = useRef(0);
  const waypointsRef = useRef<THREE.Vector3[]>([]);
  const waypointIdxRef = useRef(0);
  // Distance from the start of the current segment (used for hop arc)
  const segmentTotalDistRef = useRef(0);

  // Detect position change and generate waypoints
  if (player.position !== prevPositionRef.current && player.position > 0) {
    const prev = prevPositionRef.current;
    const next = player.position;
    prevPositionRef.current = next;

    const waypoints: THREE.Vector3[] = [];
    if (prev > 0) {
      // Step through every intermediate cell so the piece follows the board path
      const step = next > prev ? 1 : -1;
      for (let cell = prev + step; step > 0 ? cell <= next : cell >= next; cell += step) {
        waypoints.push(cellToPosition(cell));
      }
    } else {
      // First placement
      waypoints.push(cellToPosition(next));
    }

    // Apply stacking offset to the last waypoint (destination) only
    if (waypoints.length > 0 && totalAtSameCell > 1) {
      const last = waypoints[waypoints.length - 1];
      last.x += (offsetIndex % 2) * OFFSET_SPACING - OFFSET_SPACING / 2;
      last.z += Math.floor(offsetIndex / 2) * OFFSET_SPACING - OFFSET_SPACING / 2;
    }

    waypointsRef.current = waypoints;
    waypointIdxRef.current = 0;
    segmentTotalDistRef.current = 0;
  }

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (player.position <= 0) return;

    const waypoints = waypointsRef.current;
    const idx = waypointIdxRef.current;

    if (waypoints.length === 0 || idx >= waypoints.length) {
      // All waypoints visited — settle at final position with stacking offset
      const [x, , z] = cellToWorld(player.position);
      let ox = 0;
      let oz = 0;
      if (totalAtSameCell > 1) {
        ox = (offsetIndex % 2) * OFFSET_SPACING - OFFSET_SPACING / 2;
        oz = Math.floor(offsetIndex / 2) * OFFSET_SPACING - OFFSET_SPACING / 2;
      }
      const target = new THREE.Vector3(x + ox, Y_BASE + PIECE_HEIGHT / 2, z + oz);
      groupRef.current.position.lerp(target, 1 - Math.exp(-4 * delta));
      return;
    }

    const target = waypoints[idx];
    const pos = groupRef.current.position;

    // Horizontal distance only (ignore Y for movement)
    const dx = target.x - pos.x;
    const dz = target.z - pos.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    // Scale speed so long moves (snakes/ladders) don't take forever
    const numWaypoints = waypoints.length;
    const speedMultiplier = numWaypoints > 6 ? numWaypoints / 6 : 1;
    const speed = BASE_SPEED * speedMultiplier * delta;

    if (dist < 0.05) {
      // Reached this waypoint — snap and advance
      pos.x = target.x;
      pos.z = target.z;
      pos.y = target.y;
      waypointIdxRef.current++;
      segmentTotalDistRef.current = 0;
    } else {
      // Record total distance for this segment on first frame
      if (segmentTotalDistRef.current === 0) {
        segmentTotalDistRef.current = dist;
      }

      // Move horizontally toward waypoint
      const moveAmount = Math.min(speed, dist);
      const invDist = 1 / dist;
      pos.x += dx * invDist * moveAmount;
      pos.z += dz * invDist * moveAmount;

      // Hop arc: sine curve peaking at the midpoint of each segment
      const progress = 1 - dist / segmentTotalDistRef.current;
      const hopT = Math.max(0, Math.min(1, progress));
      pos.y = target.y + Math.sin(hopT * Math.PI) * HOP_HEIGHT;
    }
  });

  if (player.position <= 0) return null;

  return (
    <group ref={groupRef} position={[0, -10, 0]}>
      {/* Player piece body (cone shape) */}
      <mesh castShadow position={[0, 0, 0]}>
        <coneGeometry args={[PIECE_RADIUS, PIECE_HEIGHT, 12]} />
        <meshStandardMaterial color={player.color} roughness={0.3} metalness={0.2} />
      </mesh>

      {/* Top sphere */}
      <mesh castShadow position={[0, PIECE_HEIGHT / 2 + PIECE_RADIUS * 0.5, 0]}>
        <sphereGeometry args={[PIECE_RADIUS * 0.6, 12, 12]} />
        <meshStandardMaterial color={player.color} roughness={0.3} metalness={0.2} />
      </mesh>

      {/* White ring at base for visibility */}
      <mesh position={[0, -PIECE_HEIGHT / 2 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[PIECE_RADIUS * 0.8, PIECE_RADIUS * 1.1, 16]} />
        <meshStandardMaterial color="white" side={THREE.DoubleSide} />
      </mesh>

      {/* Player number floating above */}
      <Text
        position={[0, PIECE_HEIGHT / 2 + PIECE_RADIUS + 0.15, 0]}
        fontSize={0.18}
        color="white"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="black"
      >
        {(index + 1).toString()}
      </Text>
    </group>
  );
}
