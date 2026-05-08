/**
 * Visual 3D Board Test — Watch AI agents play on the 3D board in slow motion.
 *
 * Usage:
 *   1. Start backend:  pnpm --filter @snakes-and-ladders/backend local
 *   2. Start frontend: pnpm --filter @snakes-and-ladders/frontend dev
 *   3. Run this test:
 *      BASE_URL=http://localhost:3000 npx playwright test e2e/watch-3d-board.spec.ts \
 *        --headed --project=chromium
 */
import { test, expect, Browser, BrowserContext, Page } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const ROLL_DELAY_MS = 3500; // pause between rolls so you can watch animations
const MAX_ROUNDS = 40; // stop after this many full rounds (or when someone wins)

interface PlayerSession {
  context: BrowserContext;
  page: Page;
  name: string;
}

async function createPlayer(browser: Browser, name: string): Promise<PlayerSession> {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  await page.goto(BASE_URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  return { context, page, name };
}

async function cleanupPlayers(players: PlayerSession[]) {
  for (const player of players) {
    await player.context.close();
  }
}

test.setTimeout(600_000); // 10 minutes — plenty of time to watch

test('Watch 3D board — slow-rolling agents', async ({ browser }) => {
  const players: PlayerSession[] = [];

  try {
    // ── 1. Create three player sessions ──────────────────────────────────
    console.log('Creating 3 players…');
    for (const name of ['Alice', 'Bob', 'Charlie']) {
      players.push(await createPlayer(browser, name));
    }

    const creator = players[0];

    // ── 2. Creator creates the game ──────────────────────────────────────
    await creator.page.getByRole('button', { name: 'Create Game' }).click();
    await creator.page.getByPlaceholder('Enter your name').fill(creator.name);
    await creator.page.getByRole('button', { name: 'Create Game' }).click();

    await expect(creator.page.getByText('Waiting Room')).toBeVisible({ timeout: 15_000 });

    // Extract the game code
    const gameCodeText = await creator.page.locator('.text-game-primary').textContent();
    const gameCode = gameCodeText?.trim();
    expect(gameCode).toBeTruthy();
    console.log(`Game created — code: ${gameCode}`);

    // ── 3. Other players join ────────────────────────────────────────────
    for (let i = 1; i < players.length; i++) {
      const p = players[i];
      await p.page.getByRole('button', { name: 'Join Game' }).click();
      await p.page.getByPlaceholder('Enter your name').fill(p.name);
      await p.page.getByPlaceholder('Enter game code').fill(gameCode!);
      await p.page.getByRole('button', { name: 'Join Game' }).click();
      await expect(p.page.getByText('Waiting Room')).toBeVisible({ timeout: 15_000 });
      console.log(`${p.name} joined`);
    }

    // Verify all 3 players have joined (PlayerGrid shows count, not names)
    await expect(creator.page.getByText('Players (3)')).toBeVisible({ timeout: 15_000 });

    // ── 4. Creator starts the game ───────────────────────────────────────
    const startBtn = creator.page.getByRole('button', { name: 'Start Game' });
    await expect(startBtn).toBeEnabled({ timeout: 10_000 });
    await startBtn.click();
    console.log('Game started!');

    // Wait for all players to see the canvas (3D board)
    for (const p of players) {
      await expect(p.page.locator('canvas').first()).toBeVisible({ timeout: 20_000 });
    }
    console.log('All players see the 3D board');

    // Give the 3D scene a moment to fully load / render
    await creator.page.waitForTimeout(2000);

    // ── 5. Slow round-robin dice rolling ─────────────────────────────────
    let gameFinished = false;

    for (let round = 1; round <= MAX_ROUNDS && !gameFinished; round++) {
      for (const p of players) {
        if (gameFinished) break;

        try {
          // Try clicking the "Roll dice" button (aria-label used by both ThreeDice & Dice3D)
          const diceBtn = p.page.getByRole('button', { name: /roll dice/i }).first();

          const isVisible = await diceBtn.isVisible().catch(() => false);
          if (!isVisible) continue;

          const isEnabled = await diceBtn.isEnabled().catch(() => false);
          if (!isEnabled) continue;

          await diceBtn.click();
          console.log(`Round ${round}: ${p.name} rolled`);

          // Check all pages for a winner (the winning page might not be the roller's)
          for (const check of players) {
            const hasWinner = await check.page
              .getByText(/wins/i)
              .isVisible()
              .catch(() => false);
            if (hasWinner) {
              console.log(`Game over after round ${round}!`);
              gameFinished = true;
              break;
            }
          }

          // Use creator's page for the delay (it stays open the longest)
          if (!gameFinished) {
            await creator.page.waitForTimeout(ROLL_DELAY_MS);
          }
        } catch {
          // Page closed or button not clickable — skip
        }
      }
    }

    if (!gameFinished) {
      console.log(`Reached ${MAX_ROUNDS} rounds — stopping rolls.`);
    }

    // ── 6. Pause so the user can orbit / inspect the 3D board ────────────
    console.log(
      'Pausing — interact with the 3D board in the browser. Close the browser or press Resume in the Playwright inspector to end.'
    );
    await creator.page.pause();
  } finally {
    await cleanupPlayers(players);
  }
});
