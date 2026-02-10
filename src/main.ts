import './style.css';
import { FluxDropGame } from './game/Game';
import {
  unlockAudio,
  playShoot,
  playHitSame,
  playHitWrong,
  playExplosion,
  playGameOver,
} from './sound';

const HIGH_SCORE_KEY = 'fluxdrop_high';

function getHighScore(): number {
  try {
    return parseInt(localStorage.getItem(HIGH_SCORE_KEY) ?? '0', 10);
  } catch {
    return 0;
  }
}

function setHighScore(s: number): void {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(s));
  } catch {}
}

function main(): void {
  const container = document.getElementById('game-container');
  const startScreen = document.getElementById('start-screen');
  const gameOverEl = document.getElementById('game-over');
  const scoreEl = document.getElementById('score');
  const highScoreEl = document.getElementById('high-score');
  const finalScoreEl = document.getElementById('final-score');
  const playAgainBtn = document.getElementById('play-again');
  const startBtn = document.getElementById('start-btn');
  const nextOrbHint = document.getElementById('next-orb-hint');

  if (!container || !startScreen || !gameOverEl || !scoreEl || !highScoreEl) return;

  let game: FluxDropGame | null = null;

  function updateUI(score: number, gameOver: boolean): void {
    if (scoreEl) scoreEl.textContent = String(score);
    if (highScoreEl) highScoreEl.textContent = `Best ${getHighScore()}`;
    if (game && nextOrbHint) {
      const nextColor = game.getNextOrbColor();
      const names: Record<number, string> = {
        0: 'Red',
        1: 'Blue',
        2: 'Green',
        3: 'Yellow',
        4: 'Magenta',
      };
      nextOrbHint.textContent = `Next: ${names[nextColor]}`;
    }
    if (gameOver && game && finalScoreEl && gameOverEl) {
      const s = game.getScore();
      const high = getHighScore();
      if (s > high) setHighScore(s);
      finalScoreEl.textContent = `Score: ${s}`;
      gameOverEl.classList.add('visible');
    }
  }

  function startGame(): void {
    unlockAudio();
    startScreen?.classList.add('hidden');
    gameOverEl?.classList.remove('visible');
    if (game) {
      game.destroy();
      game = null;
    }
    game = new FluxDropGame(container as HTMLElement, {
      onScore: () => {},
      onGameOver: () => {
        playGameOver();
      },
      onFrame: (score, gameOver) => updateUI(score, gameOver),
      onShoot: () => playShoot(),
      onHitSame: () => playHitSame(),
      onHitWrong: () => playHitWrong(),
      onExplosion: () => {
        playExplosion();
        if (container) {
          container.style.animation = 'none';
          container.offsetHeight;
          container.style.animation = 'shake 0.2s ease-out';
          setTimeout(() => {
            container.style.animation = '';
          }, 200);
        }
      },
    });
    game.init();
  }

  startBtn?.addEventListener('click', () => {
    startGame();
  });

  playAgainBtn?.addEventListener('click', () => {
    gameOverEl?.classList.remove('visible');
    startGame();
  });

  highScoreEl.textContent = `Best ${getHighScore()}`;
  scoreEl.textContent = '0';
}

main();
