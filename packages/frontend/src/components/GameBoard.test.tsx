import type { Game, Player, BoardConfig } from '@snakes-and-ladders/shared';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

import { useGame } from '../contexts/GameContext';

import { GameBoard } from './GameBoard';

// Mock the GameContext
vi.mock('../contexts/GameContext', () => ({
  useGame: vi.fn(),
}));

// Mock the ThreeDice component (lazy loaded)
vi.mock('./ThreeDice', () => ({
  default: vi.fn(({ onRoll, disabled }: { onRoll: () => void; disabled: boolean }) => (
    <button onClick={onRoll} disabled={disabled} aria-label="Roll dice 3D">
      3D Dice
    </button>
  )),
}));

// Mock GameBoard3D to avoid WebGL in tests
vi.mock('./GameBoard3D', () => ({
  GameBoard3D: vi.fn(({ board, players }: { board: BoardConfig; players: Player[] }) => (
    <div data-testid="game-board-3d">
      <span>3D Board: {board.size} cells</span>
      <span>{players.length} players</span>
    </div>
  )),
}));

// Mock Three.js to avoid WebGL errors in tests
vi.mock('three', () => ({
  Scene: vi.fn(),
  PerspectiveCamera: vi.fn(),
  WebGLRenderer: vi.fn(() => ({
    setSize: vi.fn(),
    setPixelRatio: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    domElement: document.createElement('canvas'),
  })),
  BoxGeometry: vi.fn(() => ({ dispose: vi.fn() })),
  MeshStandardMaterial: vi.fn(() => ({ dispose: vi.fn(), map: { dispose: vi.fn() } })),
  Mesh: vi.fn(() => ({ rotation: { copy: vi.fn() } })),
  AmbientLight: vi.fn(),
  DirectionalLight: vi.fn(() => ({ position: { set: vi.fn() } })),
  CanvasTexture: vi.fn(() => ({ needsUpdate: false })),
  Euler: vi.fn(),
}));

const mockBoardConfig: BoardConfig = {
  size: 100,
  snakesAndLadders: [
    { start: 2, end: 38, type: 'ladder' },
    { start: 16, end: 6, type: 'snake' },
  ],
};

const createMockGame = (overrides: Partial<Game> = {}): Game => ({
  code: 'ABC123',
  status: 'playing',
  creatorId: 'player-1',
  board: mockBoardConfig,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

const createMockPlayer = (overrides: Partial<Player> = {}): Player => ({
  id: 'player-1',
  gameCode: 'ABC123',
  name: 'Test Player',
  color: '#EF4444',
  position: 5,
  isConnected: true,
  joinedAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

const mockUseGame = useGame as Mock;

describe('GameBoard', () => {
  let rollDiceMock: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    rollDiceMock = vi.fn();

    mockUseGame.mockReturnValue({
      game: createMockGame(),
      players: [createMockPlayer()],
      currentPlayerId: 'player-1',
      rollDice: rollDiceMock,
      lastMove: null,
      moves: [],
      resetGame: vi.fn(),
    });
  });

  describe('Rendering', () => {
    it('renders game code', () => {
      render(<GameBoard />);

      expect(screen.getByText('Game: ABC123')).toBeInTheDocument();
    });

    it('renders player list', () => {
      render(<GameBoard />);

      // Players list appears in both desktop sidebar and mobile stats sheet
      expect(screen.getAllByText('Players (1)').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Test Player').length).toBeGreaterThan(0);
    });

    it('renders the 3D game board', () => {
      render(<GameBoard />);

      expect(screen.getByTestId('game-board-3d')).toBeInTheDocument();
      expect(screen.getByText('3D Board: 100 cells')).toBeInTheDocument();
    });

    it('renders dice component', () => {
      render(<GameBoard />);

      // Dice is now rendered as a 3D component with "Roll dice" aria-label
      expect(screen.getAllByRole('button', { name: /roll dice/i }).length).toBeGreaterThan(0);
    });

    it('shows current player position', () => {
      render(<GameBoard />);

      expect(screen.getByText('Your position: 5')).toBeInTheDocument();
    });

    it('shows position 0 when player has no position', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame(),
        players: [createMockPlayer({ position: 0 })],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      expect(screen.getByText('Your position: 0')).toBeInTheDocument();
    });

    it('shows position 0 when current player not found', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame(),
        players: [createMockPlayer({ id: 'other-player' })],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      expect(screen.getByText('Your position: 0')).toBeInTheDocument();
    });

    it('shows loading message when board is not available', () => {
      const gameWithNoBoard = createMockGame();
      // @ts-expect-error - testing undefined board scenario
      gameWithNoBoard.board = undefined;

      mockUseGame.mockReturnValue({
        game: gameWithNoBoard,
        players: [createMockPlayer()],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      expect(screen.getByText('Loading board...')).toBeInTheDocument();
    });
  });

  describe('Dice Component', () => {
    it('calls rollDice when dice is clicked', () => {
      render(<GameBoard />);

      // Click the first dice button found
      const diceButtons = screen.getAllByRole('button', { name: /roll dice/i });
      fireEvent.click(diceButtons[0]);

      expect(rollDiceMock).toHaveBeenCalled();
    });

    it('is enabled when game status is playing', () => {
      render(<GameBoard />);

      const diceButtons = screen.getAllByRole('button', { name: /roll dice/i });
      expect(diceButtons[0]).not.toBeDisabled();
    });

    it('is disabled when game status is not playing', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame({ status: 'waiting' }),
        players: [createMockPlayer()],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      const diceButtons = screen.getAllByRole('button', { name: /roll dice/i });
      expect(diceButtons[0]).toBeDisabled();
    });

    it('is not present when game is finished', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame({ status: 'finished', winnerId: 'player-1' }),
        players: [createMockPlayer()],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      // Dice should not be present when there's a winner
      expect(screen.queryByRole('button', { name: /roll dice/i })).not.toBeInTheDocument();
    });
  });

  describe('Move History', () => {
    it('displays move history', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame(),
        players: [createMockPlayer()],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: {
          playerId: 'player-1',
          diceRoll: 4,
          previousPosition: 5,
          newPosition: 9,
        },
        moves: [
          {
            id: 'move-1',
            gameCode: 'ABC123',
            playerId: 'player-1',
            playerName: 'Test Player',
            playerColor: '#EF4444',
            diceRoll: 4,
            previousPosition: 5,
            newPosition: 9,
            timestamp: '2024-01-01T00:00:00Z',
          },
        ],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      // Move History appears in both desktop sidebar and mobile stats sheet
      expect(screen.getAllByText('Move History').length).toBeGreaterThan(0);
      // Player name appears in PlayerList and MoveHistory on both desktop and mobile
      expect(screen.getAllByText('Test Player').length).toBeGreaterThanOrEqual(2);
    });

    it('shows ladder effect in move history', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame(),
        players: [createMockPlayer()],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: {
          playerId: 'player-1',
          diceRoll: 1,
          previousPosition: 1,
          newPosition: 38,
          effect: { type: 'ladder', from: 2, to: 38 },
        },
        moves: [
          {
            id: 'move-1',
            gameCode: 'ABC123',
            playerId: 'player-1',
            playerName: 'Test Player',
            playerColor: '#EF4444',
            diceRoll: 1,
            previousPosition: 1,
            newPosition: 38,
            effect: { type: 'ladder', from: 2, to: 38 },
            timestamp: '2024-01-01T00:00:00Z',
          },
        ],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      // Ladder effect appears in both desktop and mobile
      expect(screen.getAllByText(/Ladder!/).length).toBeGreaterThan(0);
    });

    it('shows snake effect in move history', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame(),
        players: [createMockPlayer()],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: {
          playerId: 'player-1',
          diceRoll: 2,
          previousPosition: 14,
          newPosition: 6,
          effect: { type: 'snake', from: 16, to: 6 },
        },
        moves: [
          {
            id: 'move-1',
            gameCode: 'ABC123',
            playerId: 'player-1',
            playerName: 'Test Player',
            playerColor: '#EF4444',
            diceRoll: 2,
            previousPosition: 14,
            newPosition: 6,
            effect: { type: 'snake', from: 16, to: 6 },
            timestamp: '2024-01-01T00:00:00Z',
          },
        ],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      // Snake effect appears in both desktop and mobile
      expect(screen.getAllByText(/Snake!/).length).toBeGreaterThan(0);
    });

    it('shows empty move history when no moves', () => {
      render(<GameBoard />);

      // "No moves yet" appears in both desktop and mobile
      expect(screen.getAllByText('No moves yet').length).toBeGreaterThan(0);
    });
  });

  describe('Winner Display', () => {
    it('shows winner message when game is finished', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame({ status: 'finished', winnerId: 'player-1' }),
        players: [createMockPlayer()],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      // Winner message appears in both desktop and mobile views
      expect(screen.getAllByText('Test Player wins!').length).toBeGreaterThan(0);
    });

    it('shows correct winner name', () => {
      const players = [
        createMockPlayer({ id: 'player-1', name: 'Alice' }),
        createMockPlayer({ id: 'player-2', name: 'Bob' }),
      ];

      mockUseGame.mockReturnValue({
        game: createMockGame({ status: 'finished', winnerId: 'player-2' }),
        players,
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      // Winner message appears in both desktop and mobile views
      expect(screen.getAllByText('Bob wins!').length).toBeGreaterThan(0);
    });

    it('hides dice when there is a winner', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame({ status: 'finished', winnerId: 'player-1' }),
        players: [createMockPlayer()],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      expect(screen.queryByRole('button', { name: /roll dice/i })).not.toBeInTheDocument();
    });
  });

  describe('3D Board Rendering', () => {
    it('renders 3D board with correct board data', () => {
      render(<GameBoard />);

      expect(screen.getByTestId('game-board-3d')).toBeInTheDocument();
      expect(screen.getByText('3D Board: 100 cells')).toBeInTheDocument();
    });

    it('renders 3D board with players', () => {
      const players = [
        createMockPlayer({ id: 'player-1', name: 'Alice', position: 10, color: '#EF4444' }),
        createMockPlayer({ id: 'player-2', name: 'Bob', position: 20, color: '#3B82F6' }),
      ];

      mockUseGame.mockReturnValue({
        game: createMockGame(),
        players,
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      expect(screen.getByText('2 players')).toBeInTheDocument();
    });
  });

  describe('Mobile Stats Sheet', () => {
    it('renders mobile menu button', () => {
      const players = [
        createMockPlayer({ id: 'player-1', name: 'Alice', position: 10 }),
        createMockPlayer({ id: 'player-2', name: 'Bob', position: 5 }),
      ];

      mockUseGame.mockReturnValue({
        game: createMockGame(),
        players,
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      expect(screen.getByRole('button', { name: 'Open game menu' })).toBeInTheDocument();
    });

    it('opens mobile stats sheet when menu is tapped', () => {
      const players = [
        createMockPlayer({ id: 'player-1', name: 'Alice', position: 10 }),
        createMockPlayer({ id: 'player-2', name: 'Bob', position: 5 }),
      ];

      mockUseGame.mockReturnValue({
        game: createMockGame(),
        players,
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      fireEvent.click(screen.getByRole('button', { name: 'Open game menu' }));

      expect(screen.getByRole('dialog', { name: 'Game statistics' })).toBeInTheDocument();
    });

    it('renders menu button even when game is not playing', () => {
      mockUseGame.mockReturnValue({
        game: createMockGame({ status: 'waiting' }),
        players: [createMockPlayer()],
        currentPlayerId: 'player-1',
        rollDice: rollDiceMock,
        lastMove: null,
        moves: [],
        resetGame: vi.fn(),
      });

      render(<GameBoard />);

      // Menu button should still be present
      expect(screen.getByRole('button', { name: 'Open game menu' })).toBeInTheDocument();
    });
  });

  describe('Dice Animation', () => {
    it('renders dice component', () => {
      render(<GameBoard />);

      // Should have the Roll dice button from Dice3D fallback or the 3D dice
      const diceButtons = screen.getAllByRole('button', { name: /roll dice/i });
      expect(diceButtons.length).toBeGreaterThan(0);
    });
  });
});
