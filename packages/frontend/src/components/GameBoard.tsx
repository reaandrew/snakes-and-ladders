import { useState, lazy, Suspense } from 'react';

import { useGame } from '../contexts/GameContext';

import { Dice3D } from './Dice3D';
import { GameBoard3D } from './GameBoard3D';
import { MobileStatsSheet } from './MobileStatsSheet';
import { MoveHistory } from './MoveHistory';
import { PlayerList } from './PlayerList';
import { PositionIndicator } from './PositionIndicator';
import { WinnerModal } from './WinnerModal';

// Lazy load ThreeDice for bundle optimization
const ThreeDice = lazy(() => import('./ThreeDice'));

export function GameBoard() {
  const { game, players, currentPlayerId, rollDice, lastMove, moves, resetGame } = useGame();
  const board = game?.board;

  const currentPlayer = players.find((p) => p.id === currentPlayerId);
  const winner = game?.winnerId ? players.find((p) => p.id === game.winnerId) : null;

  // Mobile stats sheet state
  const [isMobileStatsExpanded, setIsMobileStatsExpanded] = useState(false);

  // Determine if dice should animate (only for the player who rolled)
  const shouldAnimateDice = lastMove?.playerId === currentPlayerId;

  return (
    <div data-testid="game-board" className="flex min-h-[100dvh] flex-col lg:flex-row">
      {/* Mobile header with game info and menu */}
      <div className="flex items-center justify-between bg-slate-800/50 px-4 py-2 lg:hidden">
        <span className="font-mono text-lg font-bold text-game-primary">{game?.code}</span>

        {/* Center: Position/rank info */}
        {game?.status === 'playing' && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400">Pos:</span>
            <span className="font-bold text-white">{currentPlayer?.position ?? 0}</span>
          </div>
        )}

        {/* Menu button for stats */}
        <button
          onClick={() => setIsMobileStatsExpanded(true)}
          className="flex items-center gap-1 rounded-lg bg-slate-700/50 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:bg-slate-700"
          aria-label="Open game menu"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
          <span className="hidden sm:inline">Menu</span>
        </button>
      </div>

      {/* Game Board - 3D Scene */}
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="aspect-square w-full max-w-[800px] rounded-xl bg-slate-800/50 p-2 backdrop-blur sm:p-4">
          {board ? (
            <GameBoard3D
              board={board}
              players={players}
              currentPlayerPosition={currentPlayer?.position ?? 0}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400">
              Loading board...
            </div>
          )}
        </div>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden w-80 bg-slate-800/30 p-4 lg:block">
        <h2 className="mb-4 text-xl font-bold text-white">{game?.code && `Game: ${game.code}`}</h2>

        <PlayerList players={players} currentPlayerId={currentPlayerId} />

        {/* Position Indicator */}
        {game?.status === 'playing' && (
          <div className="mt-4">
            <PositionIndicator players={players} currentPlayerId={currentPlayerId} />
          </div>
        )}

        {/* Game Status - Desktop (Dice above Move History) */}
        {winner ? (
          <div className="mt-4 rounded-xl bg-game-secondary/20 p-4 text-center">
            <p className="text-lg font-bold text-game-secondary">{winner.name} wins!</p>
          </div>
        ) : (
          <div className="mt-4">
            {/* Desktop Dice */}
            <div className="flex flex-col items-center gap-3 rounded-xl bg-slate-700/30 p-4">
              <p className="text-sm text-slate-400">Click to roll</p>
              <Suspense
                fallback={
                  <Dice3D
                    onRoll={rollDice}
                    disabled={game?.status !== 'playing'}
                    lastRoll={shouldAnimateDice ? (lastMove?.diceRoll ?? null) : null}
                    size="lg"
                    animate={shouldAnimateDice}
                  />
                }
              >
                <ThreeDice
                  onRoll={rollDice}
                  disabled={game?.status !== 'playing'}
                  lastRoll={shouldAnimateDice ? (lastMove?.diceRoll ?? null) : null}
                  size="lg"
                  animate={shouldAnimateDice}
                />
              </Suspense>
              <p className="text-center text-xs text-slate-400">
                Your position: {currentPlayer?.position ?? 0}
              </p>
            </div>
          </div>
        )}

        {/* Move History */}
        {game?.status === 'playing' && (
          <div className="mt-4">
            <MoveHistory moves={moves} maxHeight="180px" />
          </div>
        )}
      </div>

      {/* Mobile Bottom Bar with Big Dice */}
      <div className="fixed inset-x-0 bottom-0 flex items-center bg-slate-900/95 p-3 backdrop-blur lg:hidden">
        {/* Left side: Last move info */}
        <div className="flex flex-1 flex-col justify-center">
          {winner ? (
            <p className="text-lg font-bold text-game-secondary">{winner.name} wins!</p>
          ) : lastMove && lastMove.playerId === currentPlayerId ? (
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-white">
                You rolled <span className="font-bold text-game-primary">{lastMove.diceRoll}</span>
              </p>
              <p className="text-xs text-slate-400">
                {lastMove.previousPosition} → {lastMove.newPosition}
                {lastMove.effect && (
                  <span
                    className={`ml-1 font-medium ${
                      lastMove.effect.type === 'ladder' ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    {lastMove.effect.type === 'ladder' ? '↑ Ladder!' : '↓ Snake!'}
                  </span>
                )}
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Tap the dice to roll</p>
          )}
        </div>

        {/* Right side: Big Dice */}
        {!winner && (
          <div className="ml-4 flex-shrink-0">
            <Suspense
              fallback={
                <Dice3D
                  onRoll={rollDice}
                  disabled={game?.status !== 'playing'}
                  lastRoll={shouldAnimateDice ? (lastMove?.diceRoll ?? null) : null}
                  size="lg"
                  animate={shouldAnimateDice}
                />
              }
            >
              <ThreeDice
                onRoll={rollDice}
                disabled={game?.status !== 'playing'}
                lastRoll={shouldAnimateDice ? (lastMove?.diceRoll ?? null) : null}
                size="lg"
                animate={shouldAnimateDice}
              />
            </Suspense>
          </div>
        )}
      </div>

      {/* Mobile Stats Sheet */}
      {game?.status === 'playing' && (
        <MobileStatsSheet
          isExpanded={isMobileStatsExpanded}
          onToggle={() => setIsMobileStatsExpanded((prev) => !prev)}
          players={players}
          currentPlayerId={currentPlayerId}
          moves={moves}
        />
      )}

      {/* Spacer for fixed bottom bar on mobile */}
      <div className="h-24 lg:hidden" />

      {/* Winner Modal */}
      {winner && game?.status === 'finished' && (
        <WinnerModal
          winnerName={winner.name}
          winnerColor={winner.color}
          isCurrentPlayer={winner.id === currentPlayerId}
          onPlayAgain={resetGame}
          onLeaveGame={resetGame}
        />
      )}
    </div>
  );
}
