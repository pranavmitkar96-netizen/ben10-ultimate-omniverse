import { getGame } from './Game';
import type { Action } from './core/Input';
import { deleteSave, writeSettings } from './core/Save';
import { defaultSettings, useGameStore, type Settings } from './core/Store';

/** Thin, null-safe bridge between React and the running engine. */
export function game() {
  return getGame();
}

export function updateSettings(patch: Partial<Settings>) {
  const next: Settings = { ...useGameStore.getState().settings, ...patch };
  useGameStore.setState({ settings: next });
  writeSettings(next);
  getGame()?.applySettings(next);
}

export function resetSettings() {
  updateSettings({ ...defaultSettings });
}

export function saveNow() {
  getGame()?.saveGame(true);
}

export function clearSave() {
  deleteSave();
  useGameStore.setState({ saveExists: false });
  getGame()?.notify('Save deleted', 'Start a new game when you are ready.');
}

export function startNewGame() {
  getGame()?.startNewGame();
}

export function continueGame() {
  getGame()?.continueGame();
}

export function transformInto(id: string) {
  getGame()?.transformAlien(id);
}

export function previewAlien(id: string) {
  getGame()?.selectAlienPreview(id);
}

export function toggleOmnitrix() {
  getGame()?.toggleOmnitrix();
}

export function closeOverlay() {
  getGame()?.closeOverlay();
}

export function openOverlay(o: 'map' | 'missions' | 'aliens' | 'achievements' | 'settings' | 'controls') {
  getGame()?.openOverlay(o);
}

export function pauseGame() {
  getGame()?.pause();
}

export function resumeGame() {
  getGame()?.resume();
}

export function exitToMenu() {
  getGame()?.exitToMenu();
}

export function respawn() {
  getGame()?.respawnPlayer();
}

export function fastTravel(id: string) {
  getGame()?.fastTravel(id);
}

export function advanceDialogue() {
  getGame()?.advanceDialogue();
}

export function useAbility(index: 0 | 1) {
  getGame()?.usePlayerAbility(index);
}

export function claimContract(id: string) {
  getGame()?.claimContract(id);
}

export function travelPoints() {
  return getGame()?.getTravelPoints() ?? [];
}

export function pressAction(action: Action) {
  getGame()?.input.press(action);
}

export function releaseAction(action: Action) {
  getGame()?.input.release(action);
}

export function setVirtual(action: Action, down: boolean) {
  getGame()?.input.setVirtual(action, down);
}

export function setMoveAxis(x: number, y: number) {
  getGame()?.input.setMoveAxis(x, y);
}

export function addLook(dx: number, dy: number) {
  getGame()?.input.addLook(dx, dy);
}

export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    /* fullscreen can be blocked by the host browser */
  }
}

export function isTouchDevice() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
}
