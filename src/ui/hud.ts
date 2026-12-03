export type JumpTarget = 'gate' | 'altar' | 'holy' | 'most-holy';

export function createHud(onJump: (target: JumpTarget) => void): void {
  const quickNav = document.getElementById('quick-nav') as HTMLElement;
  quickNav.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onJump(btn.dataset.jump as JumpTarget);
    });
  });
}
