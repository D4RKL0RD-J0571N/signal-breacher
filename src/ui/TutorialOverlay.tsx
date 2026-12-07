import React, { useState } from 'react';
import { useI18n } from '../i18n/i18n';
import type { TranslationDictionary } from '../i18n/types';

interface TutorialOverlayProps {
  onComplete: () => void;
}

const STEPS: ReadonlyArray<{
  titleKey: keyof TranslationDictionary;
  descKey: keyof TranslationDictionary;
  accent: string;
}> = [
  { titleKey: 'tutorialStep1Title', descKey: 'tutorialStep1Desc', accent: '#38BDF8' },
  { titleKey: 'tutorialStep2Title', descKey: 'tutorialStep2Desc', accent: '#F59E0B' },
  { titleKey: 'tutorialStep3Title', descKey: 'tutorialStep3Desc', accent: '#10B981' },
  { titleKey: 'tutorialStep4Title', descKey: 'tutorialStep4Desc', accent: '#F43F5E' },
];

function renderStepIllustration(stepIdx: number, accent: string): React.ReactNode {
  if (stepIdx === 0) {
    return (
      <svg viewBox="0 0 120 72" className="w-28 h-16">
        <circle cx="60" cy="36" r="22" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="5 4" />
        <path d="M48 24h-6v6M72 24h6v6M48 48h-6v-6M72 48h6v-6" stroke="#FBBF24" strokeWidth="2.2" fill="none" />
        <polygon points="60,26 69,36 60,46 51,36" fill="#FB7185" fillOpacity="0.45" stroke="#FB7185" strokeWidth="1.8" />
      </svg>
    );
  }
  if (stepIdx === 1) {
    return (
      <svg viewBox="0 0 120 72" className="w-28 h-16">
        <circle cx="84" cy="36" r="18" fill="none" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="4 4" />
        <polygon points="30,36 37,29 44,36 37,43" fill={accent} />
        <polygon points="52,24 58,18 64,24 58,30" fill="#FEF08A" />
        <path d="M46 36h26M64 26l14 8" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />
        <rect x="76" y="32" width="16" height="8" rx="4" fill={accent} />
      </svg>
    );
  }
  if (stepIdx === 2) {
    return (
      <svg viewBox="0 0 120 72" className="w-28 h-16">
        <rect x="16" y="14" width="24" height="44" rx="4" fill="#18181B" stroke={accent} strokeWidth="1.8" />
        <rect x="48" y="10" width="24" height="52" rx="4" fill="#18181B" stroke="#F59E0B" strokeWidth="2" />
        <rect x="80" y="14" width="24" height="44" rx="4" fill="#18181B" stroke="#38BDF8" strokeWidth="1.8" />
        <circle cx="60" cy="36" r="6" fill="#F59E0B" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 72" className="w-28 h-16">
      <circle cx="60" cy="36" r="24" fill="none" stroke={accent} strokeWidth="2.4" />
      <circle cx="60" cy="36" r="13" fill="none" stroke="#F59E0B" strokeWidth="1.8" strokeDasharray="4 3" />
      <path d="M24 36h10M86 36h10M91 31v10" stroke="#E4E4E7" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ onComplete }) => {
  const { t } = useI18n();
  const [stepIdx, setStepIdx] = useState(0);
  const current = STEPS[stepIdx];
  const isLast = stepIdx === STEPS.length - 1;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-[2px] p-3 select-none"
      data-testid="tutorial-overlay"
    >
      <div className="w-full max-w-md rounded-xl border border-[var(--sb-accent)]/45 bg-[var(--sb-surface)] p-5 shadow-2xl space-y-4 text-center">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span style={{ color: current.accent }} className="font-bold tracking-wider">
            {t('tutorialBadge', { step: stepIdx + 1 })}
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="tutorial-skip-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onComplete();
            }}
            className="px-2 py-0.5 rounded border border-[var(--sb-border)] bg-[var(--sb-surface-alt)] hover:border-[var(--sb-text-muted)] text-[var(--sb-text-secondary)] cursor-pointer"
          >
            {t('tutorialSkip')}
          </button>
        </div>

        <div className="flex justify-center py-2 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-bg)]">
          {renderStepIllustration(stepIdx, current.accent)}
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base sm:text-lg font-bold text-[var(--sb-text)]">
            {t(current.titleKey)}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--sb-text-secondary)] leading-relaxed">
            {t(current.descKey)}
          </p>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                tabIndex={-1}
                aria-label={`Step ${idx + 1}`}
                onClick={() => setStepIdx(idx)}
                className="h-2 rounded-full transition-all cursor-pointer"
                style={{
                  width: idx === stepIdx ? 20 : 8,
                  backgroundColor: idx === stepIdx ? current.accent : 'var(--sb-border-strong)',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-testid="tutorial-next-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              if (isLast) onComplete();
              else setStepIdx((s) => s + 1);
            }}
            className="px-5 py-2 rounded-lg bg-[var(--sb-accent)] hover:bg-[var(--sb-accent-hover)] text-[var(--sb-accent-contrast)] font-bold text-xs sm:text-sm cursor-pointer"
          >
            {isLast ? t('tutorialDone') : t('tutorialNext')}
          </button>
        </div>
      </div>
    </div>
  );
};
