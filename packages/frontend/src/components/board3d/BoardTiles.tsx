import { Text } from '@react-three/drei';
import type { BoardConfig } from '@snakes-and-ladders/shared';
import { useMemo } from 'react';

const BOARD_SIZE = 10;
const TILE_SIZE = 1;
const TILE_HEIGHT = 0.15;
const COLOR_A = '#374151';
const COLOR_B = '#4B5563';

/** Convert a 1-based cell number to 3D board coordinates (center of tile). */
export function cellToWorld(cellNumber: number): [number, number, number] {
  const row = Math.floor((cellNumber - 1) / BOARD_SIZE);
  const col =
    row % 2 === 0
      ? (cellNumber - 1) % BOARD_SIZE
      : BOARD_SIZE - 1 - ((cellNumber - 1) % BOARD_SIZE);

  return [
    col * TILE_SIZE - (BOARD_SIZE * TILE_SIZE) / 2 + TILE_SIZE / 2,
    TILE_HEIGHT / 2,
    row * TILE_SIZE - (BOARD_SIZE * TILE_SIZE) / 2 + TILE_SIZE / 2,
  ];
}

interface BoardTilesProps {
  board: BoardConfig;
}

export function BoardTiles({ board }: BoardTilesProps) {
  const totalCells = board.size;

  const tiles = useMemo(() => {
    const result: { cellNumber: number; position: [number, number, number]; color: string }[] = [];

    for (let cell = 1; cell <= totalCells; cell++) {
      const [x, y, z] = cellToWorld(cell);
      const row = Math.floor((cell - 1) / BOARD_SIZE);
      const col =
        row % 2 === 0 ? (cell - 1) % BOARD_SIZE : BOARD_SIZE - 1 - ((cell - 1) % BOARD_SIZE);
      const color = (row + col) % 2 === 0 ? COLOR_A : COLOR_B;

      result.push({ cellNumber: cell, position: [x, y, z], color });
    }

    return result;
  }, [totalCells]);

  return (
    <group>
      {tiles.map(({ cellNumber, position, color }) => (
        <group key={cellNumber} position={position}>
          <mesh receiveShadow>
            <boxGeometry args={[TILE_SIZE * 0.98, TILE_HEIGHT, TILE_SIZE * 0.98]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <Text
            position={[0, TILE_HEIGHT / 2 + 0.01, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.22}
            color="#9CA3AF"
            anchorX="center"
            anchorY="middle"
          >
            {cellNumber.toString()}
          </Text>
        </group>
      ))}
    </group>
  );
}
