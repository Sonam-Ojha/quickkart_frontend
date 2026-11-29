import { useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Bell, BellOff, Play, Check, Volume1, Volume2, VolumeX, Repeat, Info } from 'lucide-react';
// Same synthesised tones the restaurant partner panel uses.
import { TONES, playTone, unlockAudio, audioReady } from '../partner/sounds';

// ── Settings (per browser) ────────────────────────────────────
interface OrderSoundSettings {
  soundOn: boolean;
  tone: string;
  volume: number;      // 0–1
  repeatSecs: number;  // 0 = ring once per order
  set: (p: Partial<Omit<OrderSoundSettings, 'set'>>) => void;
}

export const useOrderSound = create<OrderSoundSettings>()(
  persist(
    (set) => ({ soundOn: true, tone: 'ringtone', volume: 0.8, repeatSecs: 10, set: (p) => set(p) }),
    { name: 'qk-admin-order-alerts' },
  ),
);

/** Ring with the chosen tone and volume (no-op when sound is off or locked). */
export const ringOrderSound = () => {
  const s = useOrderSound.getState();
  if (s.soundOn) playTone(s.tone, s.volume);
};

const REPEAT = [
  { secs: 0,  label: 'Once' },
  { secs: 5,  label: 'Every 5s' },
  { secs: 10, label: 'Every 10s' },
  { secs: 30, label: 'Every 30s' },
];

/** Settings → Order Sound tab. Changes apply instantly; nothing to save. */
export function OrderSoundSettingsPanel() {
  const s = useOrderSound();
  const [playing, setPlaying] = useState<string | null>(null);

  const preview = async (id: string, volume = s.volume) => {
    await unlockAudio();
    playTone(id, volume);
    setPlaying(id);
    setTimeout(() => setPlaying(p => (p === id ? null : p)), 1200);
  };

  const VolIcon = s.volume === 0 ? VolumeX : s.volume < 0.5 ? Volume1 : Volume2;
  const dim = s.soundOn ? '' : 'opacity-50 pointer-events-none';

  return (
    <div className="space-y-6">
      {/* On / off */}
      <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
        <div className="flex items-center gap-3">
          {s.soundOn ? <Bell size={18} className="text-green-600" /> : <BellOff size={18} className="text-slate-400" />}
          <div>
            <p className="text-sm font-semibold text-slate-800">Sound for new orders</p>
            <p className="text-xs text-slate-400 mt-0.5">Quick, food and print orders — plus "not accepted" and "refund needed" alerts</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { const on = !s.soundOn; s.set({ soundOn: on }); if (on) preview(s.tone); }}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
            s.soundOn ? 'bg-[#EA580C]' : 'bg-slate-200'}`}
          aria-label="Toggle order sound"
        >
          <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
            s.soundOn ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
      </div>

      {/* Tone */}
      <div className={dim}>
        <h3 className="text-sm font-semibold text-slate-800">Tone</h3>
        <p className="text-xs text-slate-400 mb-3">Tap a tone to hear it and pick it.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {TONES.map(t => {
            const sel = s.tone === t.id;
            return (
              <button key={t.id} type="button" onClick={() => { s.set({ tone: t.id }); preview(t.id); }}
                className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-colors ${
                  sel ? 'border-[#EA580C] bg-orange-50' : 'border-slate-200 hover:border-slate-300 bg-white'}`}>
                <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  sel ? 'bg-[#EA580C] text-white' : 'bg-slate-100 text-slate-500'}`}>
                  <Play size={16} className="ml-0.5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-slate-900 text-sm">{t.name}</span>
                  <span className="block text-xs text-slate-500 truncate">{playing === t.id ? 'Playing…' : t.hint}</span>
                </span>
                {sel && (
                  <span className="w-5 h-5 rounded-full bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className={`grid grid-cols-1 lg:grid-cols-2 gap-6 ${dim}`}>
        {/* Volume */}
        <div>
          <h3 className="text-sm font-semibold text-slate-800 mb-3">Volume</h3>
          <div className="flex items-center gap-3">
            <VolIcon size={18} className="text-slate-500 shrink-0" />
            <input type="range" min={0} max={100} step={5} value={Math.round(s.volume * 100)}
              onChange={e => s.set({ volume: Number(e.target.value) / 100 })}
              onPointerUp={() => preview(s.tone)} onKeyUp={() => preview(s.tone)}
              className="flex-1 accent-[#EA580C] h-2" />
            <span className="w-10 text-right text-sm font-semibold text-slate-700">{Math.round(s.volume * 100)}%</span>
          </div>
          <p className="text-xs text-slate-400 mt-2">Also keep the computer volume up.</p>
        </div>

        {/* Repeat */}
        <div>
          <h3 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
            <Repeat size={15} className="text-slate-500" /> Keep ringing
          </h3>
          <div className="grid grid-cols-4 gap-2">
            {REPEAT.map(o => (
              <button key={o.secs} type="button" onClick={() => s.set({ repeatSecs: o.secs })}
                className={`h-10 rounded-lg text-xs sm:text-sm font-semibold border ${
                  s.repeatSecs === o.secs ? 'bg-[#0F1923] border-[#0F1923] text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                {o.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2">Rings until you close or open the new-order card.</p>
        </div>
      </div>

      <div className="flex gap-2 text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl p-3">
        <Info size={14} className="shrink-0 mt-0.5" />
        <span>
          Changes apply straight away — no need to press Save. They are kept on this browser only,
          so set them on each computer that watches orders. Keep an admin tab open to hear new orders.
          {!audioReady() && s.soundOn && ' After reloading, tap anywhere on the page once so the browser allows sound.'}
        </span>
      </div>
    </div>
  );
}
