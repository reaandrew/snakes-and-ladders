import { Canvas } from '@react-three/fiber';
import type { BoardConfig, Player } from '@snakes-and-ladders/shared';
import { useMemo } from 'react';

import { BoardLighting } from './board3d/BoardLighting';
import { BoardTiles } from './board3d/BoardTiles';
import { CameraController } from './board3d/CameraController';
import { LadderMesh } from './board3d/LadderMesh';
import { PlayerPiece } from './board3d/PlayerPiece';
import { SnakeMesh } from './board3d/SnakeMesh';

interface GameBoard3DProps {
  board: BoardConfig;
  players: Player[];
  currentPlayerPosition: number;
}

export function GameBoard3D({ board, players, currentPlayerPosition }: GameBoard3DProps) {
  // Pre-compute per-cell player counts for offset logic
  const playerCellInfo = useMemo(() => {
    const cellCounts = new Map<number, number>();
    const cellIndices = new Map<string, number>();

    players.forEach((p) => {
      if (p.position > 0) {
        const count = cellCounts.get(p.position) ?? 0;
        cellIndices.set(p.id, count);
        cellCounts.set(p.position, count + 1);
      }
    });

    return { cellCounts, cellIndices };
  }, [players]);

  return (
    <Canvas
      camera={{ position: [0, 9, 7], fov: 50 }}
      shadows
      style={{ width: '100%', height: '100%' }}
      data-testid="game-board-3d"
    >
      <BoardLighting />
      <CameraController currentPlayerPosition={currentPlayerPosition} />
      <BoardTiles board={board} />

      {board.snakesAndLadders.map((item) =>
        item.type === 'ladder' ? (
          <LadderMesh key={`ladder-${item.start}-${item.end}`} start={item.start} end={item.end} />
        ) : (
          <SnakeMesh key={`snake-${item.start}-${item.end}`} start={item.start} end={item.end} />
        )
      )}

      {players.map((player, index) => (
        <PlayerPiece
          key={player.id}
          player={player}
          index={index}
          totalAtSameCell={playerCellInfo.cellCounts.get(player.position) ?? 1}
          offsetIndex={playerCellInfo.cellIndices.get(player.id) ?? 0}
        />
      ))}
    </Canvas>
  );
}
