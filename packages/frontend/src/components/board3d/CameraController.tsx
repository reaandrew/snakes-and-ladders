import { OrbitControls } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import { cellToWorld } from './BoardTiles';

interface CameraControllerProps {
  currentPlayerPosition: number;
}

const BOARD_CENTER = new THREE.Vector3(0, 0, 0);
const LERP_SPEED = 2;

export function CameraController({ currentPlayerPosition }: CameraControllerProps) {
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const targetRef = useRef(BOARD_CENTER.clone());

  // Smoothly move target toward current player's position
  useFrame((_, delta) => {
    if (!controlsRef.current) return;

    let desiredTarget = BOARD_CENTER;
    if (currentPlayerPosition > 0) {
      const [x, , z] = cellToWorld(currentPlayerPosition);
      // Blend between board center and player position for a subtle focus effect
      desiredTarget = new THREE.Vector3(x * 0.3, 0, z * 0.3);
    }

    targetRef.current.lerp(desiredTarget, 1 - Math.exp(-LERP_SPEED * delta));

    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    const target = (controlsRef.current as unknown as { target: THREE.Vector3 }).target;
    target.copy(targetRef.current);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.1}
      minDistance={4}
      maxDistance={16}
      maxPolarAngle={Math.PI / 2.2}
      minPolarAngle={Math.PI / 8}
    />
  );
}
