export type JumpTarget = 'gate' | 'altar' | 'holy' | 'most-holy';

export interface HudRefs {
  syncGateButton: (isOpen: boolean) => void;
  setInteractPrompt: (text: string | null, highlightCrosshair?: boolean) => void;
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
  const interactPrompt = document.getElementById('interact-prompt') as HTMLElement | null;
  const crosshair = document.getElementById('crosshair') as HTMLElement | null;

  const syncGateButton = (isOpen: boolean) => {
    gateBtn.textContent = isOpen ? '문 닫기 (E)' : '문 열기 (E)';
    gateBtn.classList.toggle('active', isOpen);
  };

  let lastPrompt: string | null = null;
  let lastHighlight = false;
  const setInteractPrompt = (text: string | null, highlightCrosshair = false) => {
    if (text !== lastPrompt && interactPrompt) {
      lastPrompt = text;
      if (text) {
        interactPrompt.textContent = text;
        interactPrompt.classList.add('visible');
      } else {
        interactPrompt.classList.remove('visible');
      }
    }
    if (highlightCrosshair !== lastHighlight && crosshair) {
      lastHighlight = highlightCrosshair;
      crosshair.classList.toggle('can-interact', highlightCrosshair);
    }
  };

  gateBtn.addEventListener('click', () => {
    onToggleGate();
    gateBtn.blur();
  });

  syncGateButton(false);
  return { syncGateButton, setInteractPrompt };
}
