'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CloudRain, Music, Sparkles, Volume2, VolumeX, Wind, X } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { chillAudio, type ChillAudioState, type ChillSoundscape } from '@/lib/chill-audio';

const STORAGE_KEY = 'mam_chill_motion';
const SERVER_AUDIO: ChillAudioState = { mode: 'off', volume: 0.35 };
const subscribeAudio = (cb: () => void) => chillAudio.subscribe(cb);
const getAudioSnapshot = () => chillAudio.getState();
const getServerAudioSnapshot = () => SERVER_AUDIO;

type MotionPreference = 'smooth' | 'still';

const motionListeners = new Set<() => void>();

function readClientMotion(): MotionPreference {
  if (typeof document === 'undefined') return 'smooth';
  if (document.documentElement.dataset.chill === 'still') return 'still';
  if (document.documentElement.dataset.chill === 'smooth') return 'smooth';
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'still' ? 'still' : 'smooth';
  } catch {
    return 'smooth';
  }
}

function subscribeMotion(listener: () => void) {
  motionListeners.add(listener);
  if (typeof document === 'undefined') {
    return () => {
      motionListeners.delete(listener);
    };
  }
  const observer = new MutationObserver(() => listener());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-chill'],
  });
  return () => {
    observer.disconnect();
    motionListeners.delete(listener);
  };
}

const getMotionSnapshot = (): MotionPreference => readClientMotion();
const getServerMotionSnapshot = (): MotionPreference => 'smooth';

const SOUNDSCAPES: Array<{
  id: ChillSoundscape;
  label: string;
  icon: typeof VolumeX;
}> = [
  { id: 'off', label: 'Tắt âm', icon: VolumeX },
  { id: 'rain', label: 'Mưa dịu', icon: CloudRain },
  { id: 'breeze', label: 'Gió trúc', icon: Wind },
  { id: 'chimes', label: 'Đàn cổ', icon: Music },
];

export function ChillControl({ compact = false }: { compact?: boolean }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const motion = useSyncExternalStore(
    subscribeMotion,
    getMotionSnapshot,
    getServerMotionSnapshot,
  );
  const audioState = useSyncExternalStore(
    subscribeAudio,
    getAudioSnapshot,
    getServerAudioSnapshot,
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const pref = readClientMotion();
    if (document.documentElement.dataset.chill !== pref) {
      document.documentElement.dataset.chill = pref;
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const setMotion = (next: MotionPreference) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* Preference still applies to the active session. */
    }
    document.documentElement.dataset.chill = next;
    for (const listener of motionListeners) {
      listener();
    }
  };

  const playing = audioState.mode !== 'off';

  return (
    <div ref={rootRef} className={`chill-control ${compact ? 'is-compact' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        className={`chill-trigger ${open ? 'is-open' : ''} ${playing ? 'is-playing' : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t('Không gian chill')}
        title={t('Không gian chill')}
        onClick={() => setOpen((prev) => !prev)}
      >
        {playing ? (
          <span className="chill-eq" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        ) : (
          <Sparkles size={15} aria-hidden="true" />
        )}
        {!compact && <span className="chill-trigger-label">Chill</span>}
      </button>

      {open && (
        <div
          className="chill-popover"
          role="dialog"
          aria-label={t('Tùy chỉnh không gian học')}
        >
          <div className="chill-popover-head">
            <div className="chill-popover-title">
              <Sparkles size={15} aria-hidden="true" />
              <strong>{t('Không gian chill')}</strong>
            </div>
            <button
              type="button"
              className="chill-close"
              aria-label={t('Đóng bảng chill')}
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>

          <section className="chill-section">
            <div className="chill-section-row">
              <div>
                <span className="chill-section-label">{t('Hiệu ứng nền')}</span>
                <small className="chill-section-note">
                  {t('Đom đóm, sương nhẹ và chuyển động mượt')}
                </small>
              </div>
              <div className="chill-segmented" role="group" aria-label={t('Hiệu ứng nền')}>
                <button
                  type="button"
                  aria-pressed={motion === 'smooth'}
                  className={motion === 'smooth' ? 'active' : ''}
                  onClick={() => setMotion('smooth')}
                >
                  {t('Mượt')}
                </button>
                <button
                  type="button"
                  aria-pressed={motion === 'still'}
                  className={motion === 'still' ? 'active' : ''}
                  onClick={() => setMotion('still')}
                >
                  {t('Tĩnh')}
                </button>
              </div>
            </div>
          </section>

          <section className="chill-section">
            <div className="chill-section-head">
              <span className="chill-section-label">{t('Âm thanh thư giãn')}</span>
              {playing && <span className="chill-live-pill">{t('Đang phát')}</span>}
            </div>
            <div className="chill-sound-grid">
              {SOUNDSCAPES.map((item) => {
                const Icon = item.icon;
                const active = audioState.mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    className={`chill-sound-btn ${active ? 'active' : ''}`}
                    onClick={() => chillAudio.setMode(item.id)}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{t(item.label)}</span>
                  </button>
                );
              })}
            </div>

            {playing && (
              <label className="chill-volume-row">
                <span>
                  <Volume2 size={14} aria-hidden="true" />
                  <span>{t('Âm lượng')}</span>
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={audioState.volume}
                  aria-label={t('Âm lượng')}
                  onChange={(event) => chillAudio.setVolume(Number(event.target.value))}
                />
              </label>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
