export type JumpTarget = 'gate' | 'altar' | 'holy' | 'most-holy';

export interface HudRefs {
  syncGateButton: (isOpen: boolean) => void;
}

export function createHud(onJump: (target: JumpTarget) => void, onToggleGate: () => void): HudRefs {
  const quickNav = document.getElementById('quick-nav') as HTMLElement;
  quickNav.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onJump(btn.dataset.jump as JumpTarget);
      btn.blur();
    });
  });

  const gateBtn = document.getElementById('gate-toggle-btn') as HTMLButtonElement;
  const syncGateButton = (isOpen: boolean) => {
    gateBtn.textContent = isOpen ? '문 닫기' : '들어가기';
    gateBtn.classList.toggle('active', isOpen);
  };

  gateBtn.addEventListener('click', () => {
    onToggleGate();
    gateBtn.blur();
  });

  syncGateButton(false);
  return { syncGateButton };
}
