import React, { useState } from 'react';
import {
  Bell, Send, Clock, Signal, Wifi, BatteryFull, Lock, Flashlight, Camera,
  Star, Mic, ChevronRight, ChevronLeft,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { BroadcastLog } from './BroadcastLog';
import { RecipientPicker } from './RecipientPicker';
import api from '../../lib/api';

type Channel = 'push' | 'email' | 'sms';

const PHONE_FONT = { fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif' };

// ── Reusable iPhone bezel — status bar + dynamic island only; screen content is passed as children ──
function PhoneFrame({
  statusBarClass,
  background,
  children,
}: {
  statusBarClass: string;
  background: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-[300px] select-none" style={PHONE_FONT}>
      {/* Titanium-look outer edge */}
      <div className="relative rounded-[3.4rem] p-[3.5px] bg-gradient-to-br from-[#7a7a7d] via-[#3a3a3c] to-[#161618] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.6)]">
        {/* Black inner bezel */}
        <div className="relative bg-black rounded-[3.25rem] p-[10px]">
          {/* Side buttons (subtle 3D via gradient) */}
          <div className="absolute -left-[2px] top-[100px] w-[2.5px] h-6 bg-gradient-to-b from-[#8a8a8d] via-[#4a4a4c] to-[#2b2b2d] rounded-l-sm" />
          <div className="absolute -left-[2px] top-[136px] w-[2.5px] h-11 bg-gradient-to-b from-[#8a8a8d] via-[#4a4a4c] to-[#2b2b2d] rounded-l-sm" />
          <div className="absolute -left-[2px] top-[182px] w-[2.5px] h-11 bg-gradient-to-b from-[#8a8a8d] via-[#4a4a4c] to-[#2b2b2d] rounded-l-sm" />
          <div className="absolute -right-[2px] top-[155px] w-[2.5px] h-14 bg-gradient-to-b from-[#8a8a8d] via-[#4a4a4c] to-[#2b2b2d] rounded-r-sm" />

          {/* Screen */}
          <div className="relative flex flex-col aspect-[9/19.5] rounded-[2.75rem] overflow-hidden ring-1 ring-white/10" style={background}>
            {/* Glass glare */}
            <div
              className="pointer-events-none absolute inset-0 z-30"
              style={{ backgroundImage: 'linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 22%)' }}
            />

            {/* Dynamic island */}
            <div className="absolute top-[10px] left-1/2 -translate-x-1/2 w-[100px] h-[28px] bg-black rounded-full z-20 flex items-center justify-end pr-2.5 shadow-[inset_0_0_2px_rgba(255,255,255,0.15)]">
              <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#1a1a2e] to-black ring-[0.5px] ring-white/20" />
            </div>

            {/* Status bar */}
            <div className={`relative z-10 flex items-center justify-between px-7 pt-3.5 text-[13px] font-semibold tracking-tight ${statusBarClass}`}>
              <span>9:41</span>
              <div className="flex items-center gap-1.5">
                <Signal size={13} strokeWidth={2.5} />
                <Wifi size={14} strokeWidth={2.5} />
                <BatteryFull size={19} strokeWidth={2} />
              </div>
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Push notification — iOS lock screen ──────────────────────────────────────
function PushPreview({ title, body }: { title: string; body: string }) {
  return (
    <PhoneFrame
      statusBarClass="text-white"
      background={{
        backgroundImage:
          'radial-gradient(circle at 18% 15%, rgba(255,255,255,0.20), transparent 42%),' +
          'radial-gradient(circle at 85% 12%, rgba(255,171,102,0.35), transparent 45%),' +
          'radial-gradient(circle at 75% 80%, rgba(120,140,255,0.30), transparent 50%),' +
          'radial-gradient(circle at 15% 85%, rgba(255,120,160,0.22), transparent 45%),' +
          'linear-gradient(160deg, #3a3d6b 0%, #22223f 45%, #0c0c1a 100%)',
      }}
    >
      {/* Middle: lock icon + clock + notification */}
      <div className="relative z-10 flex-1 flex flex-col items-center pt-3">
        <Lock size={14} className="text-white/85" strokeWidth={2.25} />
        <div className="text-center mt-2 mb-5">
          <div className="text-white text-[58px] font-semibold leading-none tracking-tight">9:41</div>
          <div className="text-white/80 text-[13px] mt-2 font-medium">Monday, 17 August</div>
        </div>

        <div className="w-full px-3.5">
          {(title || body) ? (
            <div className="bg-white/15 backdrop-blur-xl rounded-2xl p-3.5 border border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.25)]">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 rounded-lg bg-[#EA580C] flex items-center justify-center shadow-sm">
                  <Bell size={10} className="text-white" />
                </div>
                <span className="text-white/60 text-[10px]">Jhatpats · now</span>
              </div>
              <div className="text-white text-sm font-semibold leading-snug">{title || 'Notification title'}</div>
              {body && <div className="text-white/70 text-xs mt-1 leading-relaxed">{body.slice(0, 80)}{body.length > 80 ? '...' : ''}</div>}
            </div>
          ) : (
            <div className="text-center text-white/25 text-xs mt-6">
              Preview appears here
            </div>
          )}
        </div>
      </div>

      {/* Bottom: flashlight / camera shortcuts + home indicator */}
      <div className="relative z-10 pb-2.5">
        <div className="flex justify-between px-8 mb-5">
          <div className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-xl flex items-center justify-center ring-1 ring-white/10">
            <Flashlight size={17} className="text-white" strokeWidth={2} />
          </div>
          <div className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-xl flex items-center justify-center ring-1 ring-white/10">
            <Camera size={17} className="text-white" strokeWidth={2} />
          </div>
        </div>
        <div className="flex justify-center">
          <div className="w-[130px] h-[5px] bg-white/85 rounded-full" />
        </div>
      </div>
    </PhoneFrame>
  );
}

// ── Email — Gmail inbox app ───────────────────────────────────────────────────
// Shows the opened mail, laid out like mail.service.js renders it, so the
// preview is what the customer actually receives — not just an inbox row.
function EmailPreview({ title, body, ctaUrl }: { title: string; body: string; ctaUrl?: string }) {
  const paragraphs = body.split(/\n{2,}/).filter(Boolean);
  return (
    <PhoneFrame statusBarClass="text-black" background={{ backgroundColor: '#ffffff' }}>
      {/* Gmail top bar — opened message */}
      <div className="relative z-10 flex items-center gap-3 px-4 pt-3 pb-2.5 border-b border-slate-100">
        <ChevronLeft size={18} className="text-slate-600 shrink-0" />
        <span className="flex-1 text-[12px] font-semibold text-slate-700 truncate">
          {title || 'Notification title'}
        </span>
        <Star size={15} className="text-slate-300 shrink-0" />
      </div>

      {/* Sender row */}
      <div className="relative z-10 flex items-center gap-2.5 px-4 py-2.5">
        <div className="w-8 h-8 rounded-full bg-[#EA580C] flex items-center justify-center text-white text-[11px] font-bold shrink-0">J</div>
        <div className="flex-1 min-w-0">
          <div className="text-black text-[12px] font-bold truncate">Jhatpats</div>
          <div className="text-slate-400 text-[10px] truncate">to me · 9:41 AM</div>
        </div>
      </div>

      {/* The mail body */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 pb-6">
        <div className="bg-white rounded-lg border border-slate-100 p-3.5">
          <p className="text-[13px] font-extrabold mb-2.5">
            <span className="text-[#EA580C]">jhat</span><span className="text-[#0F766E]">pats</span>
          </p>
          {(title || body) ? (
            <>
              {title && <p className="text-[12px] font-bold text-slate-900 leading-snug mb-2">{title}</p>}
              {paragraphs.map((p, i) => (
                <p key={i} className="text-[11px] text-slate-600 leading-relaxed mb-2 whitespace-pre-wrap break-words">{p}</p>
              ))}
              {ctaUrl && (
                <div className="inline-block mt-1.5 bg-[#EA580C] text-white text-[10px] font-bold px-3.5 py-2 rounded-md">
                  Open Jhatpats
                </div>
              )}
              <div className="border-t border-slate-100 mt-3 pt-2">
                <p className="text-[8px] text-slate-400 leading-relaxed">
                  You are receiving this because you have a Jhatpats account.<br />
                  Jhatpats · Faridabad, Haryana · info@jhatpats.com
                </p>
              </div>
            </>
          ) : (
            <p className="text-[11px] text-slate-300">Preview appears here</p>
          )}
        </div>
      </div>

      {/* Home indicator */}
      <div className="relative z-10 flex justify-center pb-2.5 pt-2">
        <div className="w-[130px] h-[5px] bg-black/70 rounded-full" />
      </div>
    </PhoneFrame>
  );
}

// ── SMS — iMessage-style thread ───────────────────────────────────────────────
function SmsPreview({ title, body }: { title: string; body: string }) {
  return (
    <PhoneFrame statusBarClass="text-black" background={{ backgroundColor: '#ffffff' }}>
      {/* Messages header */}
      <div className="relative z-10 flex flex-col items-center pt-3 pb-3 border-b border-slate-100">
        <div className="w-9 h-9 rounded-full bg-slate-300 flex items-center justify-center text-slate-600 font-semibold text-sm mb-1">J</div>
        <div className="text-black text-[13px] font-semibold flex items-center gap-0.5">
          JHATPATS <ChevronRight size={12} className="text-slate-400" />
        </div>
        <div className="text-slate-400 text-[10px]">Text Message</div>
      </div>

      {/* Chat area */}
      <div className="relative z-10 flex-1 px-3 pt-4 flex flex-col justify-end">
        <div className="text-center text-slate-400 text-[10px] mb-3">Today 9:41 AM</div>
        {(title || body) ? (
          <div className="self-start max-w-[80%] bg-slate-200 rounded-2xl rounded-bl-sm px-3.5 py-2.5">
            {title && <div className="text-black text-sm font-semibold leading-snug">{title}</div>}
            {body && <div className="text-black text-sm leading-snug mt-0.5">{body}</div>}
          </div>
        ) : (
          <div className="text-center text-slate-300 text-xs mb-6">Preview appears here</div>
        )}
      </div>

      {/* Input bar */}
      <div className="relative z-10 px-3 pb-2 pt-3">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
            <Camera size={14} className="text-slate-500" />
          </div>
          <div className="flex-1 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center px-3 text-slate-400 text-xs">
            Text Message
          </div>
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
            <Mic size={14} className="text-slate-500" />
          </div>
        </div>
        <div className="flex justify-center">
          <div className="w-[130px] h-[5px] bg-black/70 rounded-full" />
        </div>
      </div>
    </PhoneFrame>
  );
}

const DAYS = [
  { key: 'mon', label: 'Mon' },
  { key: 'tue', label: 'Tue' },
  { key: 'wed', label: 'Wed' },
  { key: 'thu', label: 'Thu' },
  { key: 'fri', label: 'Fri' },
  { key: 'sat', label: 'Sat' },
  { key: 'sun', label: 'Sun' },
];

export function NotificationComposer() {
  const [title, setTitle]         = useState('');
  const [body, setBody]           = useState('');
  const [segment, setSegment]     = useState('all');
  const [channel, setChannel]     = useState<Channel>('push');
  const [sending, setSending]     = useState(false);
  const [result, setResult]       = useState<string | null>(null);
  const [deepLink, setDeepLink]   = useState('');
  // Hand-picked people, used when segment is 'custom'.
  const [picked, setPicked]       = useState<number[]>([]);
  const noOnePicked = segment === 'custom' && picked.length === 0;
  // Bumped after every send so the log below reloads itself.
  const [logKey, setLogKey]       = useState(0);

  // scheduling
  const [scheduled, setScheduled]   = useState(false);
  const [fromDate, setFromDate]     = useState('');
  const [toDate, setToDate]         = useState('');
  const [sendTime, setSendTime]     = useState('10:00');
  const [activeDays, setActiveDays] = useState<string[]>(['mon','tue','wed','thu','fri','sat','sun']);

  const toggleDay = (day: string) =>
    setActiveDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);

  const handleSend = async () => {
    if (!title || !body || sending || noOnePicked) return;
    setSending(true);
    setResult(null);
    try {
      const payload: Record<string, unknown> = { title, body, segment, channel };
      if (segment === 'custom') payload.userIds = picked;
      if (deepLink.trim()) payload.deepLink = deepLink.trim();
      if (scheduled) {
        payload.schedule = { fromDate, toDate, time: sendTime, days: activeDays };
      }
      const res = await api.post('/api/admin/notifications/send', payload);
      const what = channel === 'email' ? 'emails' : 'notifications';
      setResult(res.data.scheduled
        ? `🕑 Scheduled for ${res.data.total} customers`
        : segment === 'custom' && res.data.sent > 0 && res.data.total < picked.length
          ? `✅ ${res.data.sent} ${what} sent · ${picked.length - res.data.total} picked customers have no ${channel === 'email' ? 'email' : 'app'} and were skipped`
        : res.data.sent === 0
          ? `❌ ${res.data.message ?? `No ${what} went out`}`
          : `✅ ${res.data.sent} of ${res.data.total} ${what} sent`);
      setTitle('');
      setBody('');
      setDeepLink('');
      setLogKey(k => k + 1);
    } catch (err: any) {
      setResult(`❌ ${err?.response?.data?.message ?? 'Failed to send'}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Push Notifications"
        subtitle="Send notifications to app users via FCM"
        breadcrumbs={[{ label: 'Home' }, { label: 'Notifications' }]}
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Form */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5">
            <h3 className="font-semibold text-slate-800 mb-4">Compose Message</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Title *</label>
                <Input placeholder="Notification title" value={title} onChange={e => setTitle(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Message *</label>
                <textarea
                  rows={4}
                  placeholder="Write your message here..."
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-transparent resize-none placeholder:text-slate-400"
                />
                {/* 160 is the push/SMS limit — an email body has no such cap. */}
                {channel === 'email' ? (
                  <div className="text-xs text-slate-400 mt-1">{body.length} characters · blank line starts a new paragraph</div>
                ) : (
                  <div className={`text-xs mt-1 ${body.length > 160 ? 'text-amber-600' : 'text-slate-400'}`}>
                    {body.length}/160 characters{body.length > 160 ? ' · phones will cut this short' : ''}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Send To</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { value: 'all',      label: 'All Users' },
                    { value: 'active',   label: 'Active (7d)' },
                    { value: 'inactive', label: 'Inactive' },
                    { value: 'custom',   label: 'Choose customers' },
                  ].map(s => (
                    <button
                      key={s.value}
                      onClick={() => setSegment(s.value)}
                      className={`p-2.5 sm:p-3 rounded-xl border text-left transition-colors ${
                        segment === s.value ? 'border-[#EA580C] bg-orange-50' : 'border-slate-200 hover:border-orange-200'
                      }`}
                    >
                      <div className={`text-xs font-semibold ${segment === s.value ? 'text-[#EA580C]' : 'text-slate-700'}`}>{s.label}</div>
                    </button>
                  ))}
                </div>
                {segment === 'custom' && (
                  <RecipientPicker channel={channel} selected={picked} onChange={setPicked} />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Deep Link (optional)</label>
                <Input placeholder="jhatpats://offers/..." value={deepLink} onChange={e => setDeepLink(e.target.value)} />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={scheduled}
                  onChange={e => setScheduled(e.target.checked)}
                  className="accent-[#EA580C]"
                  id="schedule"
                />
                <label htmlFor="schedule" className="text-sm text-slate-700 cursor-pointer">Schedule for later</label>
              </div>

              {scheduled && (
                <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-slate-50">
                  {/* Date range */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">From Date</label>
                      <Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">To Date</label>
                      <Input type="date" value={toDate} onChange={e => setToDate(e.target.value)} min={fromDate} />
                    </div>
                  </div>

                  {/* Time */}
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Send Time (daily)</label>
                    <Input type="time" value={sendTime} onChange={e => setSendTime(e.target.value)} className="w-36" />
                  </div>

                  {/* Days of week */}
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-2">Repeat on Days</label>
                    <div className="flex gap-2 flex-wrap">
                      {DAYS.map(d => (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => toggleDay(d.key)}
                          className={`w-10 h-10 rounded-full text-xs font-semibold border transition-colors ${
                            activeDays.includes(d.key)
                              ? 'bg-[#EA580C] border-[#EA580C] text-white'
                              : 'bg-white border-slate-200 text-slate-500 hover:border-orange-300'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400 mt-2">
                      {activeDays.length === 7
                        ? 'Every day'
                        : activeDays.length === 0
                        ? 'No days selected'
                        : `Every ${activeDays.map(d => DAYS.find(x => x.key === d)?.label).join(', ')}`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
          {result && (
            <div className={`text-sm px-3 py-2 rounded-lg ${result.startsWith('❌') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
              {result}
            </div>
          )}
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1">
              <Clock size={14} /> Save Draft
            </Button>
            <Button className="flex-1" disabled={!title || !body || sending || channel === 'sms' || noOnePicked} onClick={handleSend}>
              <Send size={14} />
              {sending ? 'Sending...'
                : channel === 'sms' ? 'SMS not available'
                : noOnePicked ? 'Pick customers first'
                : scheduled ? 'Schedule'
                : channel === 'email' ? 'Send Email' : 'Send Now'}
            </Button>
          </div>

          {channel === 'sms' && (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
              SMS is preview only. In India every marketing SMS needs its own DLT-registered
              template, so it cannot be sent from a free-text box like this one.
            </p>
          )}
          {channel === 'email' && (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
              Goes to customers who have an email on their account — one mail each, nobody sees another address.
            </p>
          )}

          <BroadcastLog refreshKey={logKey} />
        </div>

        {/* Preview */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 lg:sticky lg:top-4">
            <h3 className="font-semibold text-slate-800 mb-4 text-sm">Preview</h3>

            {/* Channel tabs */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { value: 'push' as Channel,  label: 'Push' },
                { value: 'email' as Channel, label: 'Email' },
                { value: 'sms' as Channel,   label: 'SMS' },
              ].map(c => (
                <button
                  key={c.value}
                  onClick={() => setChannel(c.value)}
                  className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    channel === c.value ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]' : 'border-slate-200 text-slate-500 hover:border-orange-200'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {channel === 'push'  && <PushPreview  title={title} body={body} />}
            {channel === 'email' && <EmailPreview title={title} body={body} ctaUrl={deepLink.trim() || undefined} />}
            {channel === 'sms'   && <SmsPreview   title={title} body={body} />}
          </div>
        </div>
      </div>
    </div>
  );
}
