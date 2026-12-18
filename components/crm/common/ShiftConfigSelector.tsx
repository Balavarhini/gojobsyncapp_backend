'use client';

import React from 'react';
import { Clock } from 'lucide-react';
import {
  formatTime12h,
  getAutoShiftSlots,
  minutesToHHMM,
  parseAutoTargetHours,
  parseTimeToMinutes,
  resolveCustomShift,
} from '@/lib/shiftConfig';

interface ShiftConfigSelectorProps {
  shiftStartTime: string;
  shiftEndTime: string;
  gracePeriodMinutes: number;
  onChange: (updates: {
    shiftStartTime?: string;
    shiftEndTime?: string;
    gracePeriodMinutes?: number;
  }) => void;
  showHeader?: boolean;
}

const PRESET_MAP: Record<string, { start: string; end: string }> = {
  morning: { start: '07:00', end: '14:00' },
  general_9_5: { start: '09:00', end: '17:00' },
  general_10_6: { start: '10:00', end: '18:00' },
  second: { start: '14:00', end: '21:00' },
  custom: { start: '09:30', end: '18:30' },
};

function getPresetKey(startStr?: string | null): string {
  const s = (startStr || '').trim();
  if (!s || s === 'auto') return 'auto';
  if (s === '07:00') return 'morning';
  if (s === '09:00') return 'general_9_5';
  if (s === '10:00') return 'general_10_6';
  if (s === '14:00') return 'second';
  return 'custom';
}

function calculateCutoff12h(startStr: string, graceMins: number): string {
  const startMins = parseTimeToMinutes(startStr) ?? 9 * 60 + 30;
  const cutoff = startMins + (Number(graceMins) || 0);
  return formatTime12h(minutesToHHMM(cutoff));
}

export default function ShiftConfigSelector({
  shiftStartTime,
  shiftEndTime,
  gracePeriodMinutes,
  onChange,
  showHeader = true,
}: ShiftConfigSelectorProps) {
  const presetKey = getPresetKey(shiftStartTime);
  const isAuto = presetKey === 'auto';
  const autoTargetHours = parseAutoTargetHours(shiftEndTime);
  const autoSlots = getAutoShiftSlots(autoTargetHours);

  const currentShift = !isAuto ? resolveCustomShift(shiftStartTime, shiftEndTime) : null;

  // Adjust end time when clicking a quick target hours pill (7h / 8h / 9h) on a specific shift
  const applyTargetHoursToShift = (targetHours: number) => {
    if (isAuto) {
      onChange({
        shiftStartTime: 'auto',
        shiftEndTime: targetHours === 7 ? 'auto' : `auto:${targetHours}`,
      });
      return;
    }
    const startMins = parseTimeToMinutes(shiftStartTime) ?? 9 * 60;
    const isGeneral = shiftStartTime === '09:00' || shiftStartTime === '10:00' || shiftStartTime === '09:30';
    const breakHours = isGeneral ? 1 : 0;
    const newEnd = minutesToHHMM(startMins + Math.round((targetHours + breakHours) * 60));
    onChange({ shiftStartTime, shiftEndTime: newEnd });
  };

  const handlePresetChange = (val: string) => {
    if (val === 'auto') {
      onChange({
        shiftStartTime: 'auto',
        shiftEndTime: autoTargetHours === 7 ? 'auto' : `auto:${autoTargetHours}`,
      });
      return;
    }
    const base = PRESET_MAP[val] || PRESET_MAP.custom;
    // Preserve 8h selection if currently configured for 8h auto-detect
    if (autoTargetHours === 8 && val !== 'custom') {
      const startMins = parseTimeToMinutes(base.start) ?? 540;
      const isGeneral = val === 'general_9_5' || val === 'general_10_6';
      const end8h = minutesToHHMM(startMins + (8 + (isGeneral ? 1 : 0)) * 60);
      onChange({ shiftStartTime: base.start, shiftEndTime: end8h });
    } else {
      onChange({ shiftStartTime: base.start, shiftEndTime: base.end });
    }
  };

  const slotIcons: Record<string, string> = {
    morning: '🌅',
    general_9_5: '☀️',
    general_10_6: '🏢',
    second: '🌆',
  };

  const slotShortNames: Record<string, string> = {
    morning: 'Morning',
    general_9_5: 'General 1',
    general_10_6: 'General 2',
    second: 'Second',
  };

  return (
    <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-3">
      {showHeader && (
        <div className="flex items-center justify-between">
          <h4 className="text-[12px] font-bold text-[#1e293b] uppercase tracking-wider flex items-center gap-1.5">
            <Clock size={14} className="text-blue-600" />
            Work Shift &amp; Login Window
          </h4>
          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
            IST
          </span>
        </div>
      )}

      {/* Preset Selector */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Preset Shift (or Auto-Detect)
        </label>
        <select
          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
          value={presetKey}
          onChange={(e) => handlePresetChange(e.target.value)}
        >
          <option value="auto">🔄 Auto-Detect Shift ({autoTargetHours}h Target - Recommended)</option>
          <option value="morning">🌅 Morning Shift (Starts 07:00 AM)</option>
          <option value="general_9_5">☀️ General Shift 1 (Starts 09:00 AM, 1h break)</option>
          <option value="general_10_6">🏢 General Shift 2 (Starts 10:00 AM, 1h break)</option>
          <option value="second">🌆 Second Shift (Starts 02:00 PM)</option>
          <option value="custom">⚙️ Custom Shift Times</option>
        </select>
      </div>

      {isAuto ? (
        <div className="p-2.5 rounded-lg bg-blue-50/80 border border-blue-200/80 text-[11px] text-blue-900 space-y-2">
          <div className="flex items-center justify-between gap-2 font-bold text-blue-950 flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
              Smart Shift Detection Active
            </span>

            {/* Quick Target Work Hours Switcher in Auto-Detect Mode */}
            <div className="inline-flex items-center gap-1 bg-white/90 p-0.5 rounded-full border border-blue-200">
              {[7, 8].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => applyTargetHoursToShift(hrs)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold transition-colors cursor-pointer ${
                    autoTargetHours === hrs
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-blue-700 hover:bg-blue-50'
                  }`}
                >
                  {hrs}h Target
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
            {autoSlots.map((slot) => (
              <div
                key={slot.id}
                className="bg-white/90 p-1.5 rounded border border-blue-100 flex items-center justify-between gap-1"
              >
                <span className="font-semibold text-slate-800 whitespace-nowrap">
                  {slotIcons[slot.id]} {slotShortNames[slot.id]}
                </span>
                <span className="text-slate-600 font-bold whitespace-nowrap">
                  {slot.shortLabel.match(/\(([^)]+)\)/)?.[1] || `${slot.startTime} - ${slot.endTime}`}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-blue-800/80 leading-tight">
            Need a specific shift with custom hours (e.g. 8h Morning)? Pick the shift above to edit its exact start/end time.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 p-2.5 rounded-xl bg-white border border-slate-200">
          {/* Quick Target Hours Pills + Computed Hours Badge */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-slate-700">
              Shift Duration / Hours:
            </span>
            <div className="flex items-center gap-1.5">
              {[7, 8, 9].map((hrs) => {
                const isSelected = currentShift?.targetWorkHours === hrs;
                return (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => applyTargetHoursToShift(hrs)}
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-400 hover:text-blue-600'
                    }`}
                  >
                    {hrs}h
                  </button>
                );
              })}
              {currentShift && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {currentShift.targetWorkHours}h Net
                  {currentShift.breakHours > 0 ? ` (+${currentShift.breakHours}h break)` : ''}
                </span>
              )}
            </div>
          </div>

          {/* Editable Start & End Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Shift Login Time *
              </label>
              <input
                type="time"
                value={shiftStartTime}
                onChange={(e) => onChange({ shiftStartTime: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Starts: {formatTime12h(shiftStartTime)}
              </span>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Shift Logout Time *
              </label>
              <input
                type="time"
                value={shiftEndTime}
                onChange={(e) => onChange({ shiftEndTime: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Ends: {formatTime12h(shiftEndTime)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Grace Period */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-semibold text-slate-700">
            Login Grace Period (Minutes)
          </label>
          <span className="text-xs font-bold text-blue-600">
            +{gracePeriodMinutes ?? 15} mins
          </span>
        </div>
        <div className="relative">
          <input
            type="number"
            min="0"
            max="120"
            value={gracePeriodMinutes ?? 15}
            onChange={(e) =>
              onChange({ gracePeriodMinutes: Math.max(0, parseInt(e.target.value, 10) || 0) })
            }
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 pr-14 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="15"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium pointer-events-none">
            mins
          </span>
        </div>
      </div>

      {/* Summary Banner */}
      <div className="p-3 rounded-lg bg-blue-50 border border-blue-200/60 text-[11px] text-blue-900 space-y-2">
        {isAuto ? (
          <>
            <div className="flex items-center justify-between font-bold">
              <span>🟢 Allowed Login Window:</span>
              <span className="text-blue-700 font-extrabold">
                Auto +{gracePeriodMinutes ?? 15}m Grace
              </span>
            </div>
            <p className="text-[10.5px] text-slate-600 leading-snug">
              Matches employee login to nearest shift. Target: <strong>{autoTargetHours} hours</strong> of net work.
            </p>
            <div className="pt-2 border-t border-blue-200/60 flex items-center justify-between text-slate-700 font-semibold text-[10.5px]">
              <span>🔴 Scheduled Auto-Logout:</span>
              <span className="font-bold text-rose-700">Official Shift End</span>
            </div>
            <p className="text-[10px] text-slate-500">
              Unclosed sessions without manual logout terminate strictly at shift end.
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between font-bold">
              <span>🟢 Allowed Login Window:</span>
              <span className="text-blue-700 font-extrabold underline">
                Up to {calculateCutoff12h(shiftStartTime, gracePeriodMinutes ?? 15)}
              </span>
            </div>
            <p className="text-[10.5px] text-slate-600 leading-snug">
              Logins up to this cutoff are marked <strong>Present</strong>. Target work: <strong>{currentShift?.targetWorkHours ?? 7}h</strong>.
            </p>
            <div className="pt-2 border-t border-blue-200/60 flex items-center justify-between text-slate-700 font-semibold text-[10.5px]">
              <span>🔴 Scheduled Auto-Logout:</span>
              <span className="font-bold text-rose-700">At {formatTime12h(shiftEndTime)}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
