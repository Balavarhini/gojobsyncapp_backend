'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileText, X, ChevronLeft, ChevronRight } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import ClassicTemplate from './resume-templates/ClassicTemplate';
import ExecutiveTemplate from './resume-templates/ExecutiveTemplate';
import TechnicalTemplate from './resume-templates/TechnicalTemplate';
import CreativeTemplate from './resume-templates/CreativeTemplate';
import ProfileTemplate from './resume-templates/ProfileTemplate';
import CorporateTemplate from './resume-templates/CorporateTemplate';
import ModernTemplate from './resume-templates/ModernTemplate';
import ProfessionalTemplate from './resume-templates/ProfessionalTemplate';
import MinimalistTemplate from './resume-templates/MinimalistTemplate';
import ElegantTemplate from './resume-templates/ElegantTemplate';
import ManagerTemplate from './resume-templates/ManagerTemplate';
import BoldTemplate from './resume-templates/BoldTemplate';
import SidebarTemplate from './resume-templates/SidebarTemplate';
import BrownTemplate from './resume-templates/BrownTemplate';
import CircleTemplate from './resume-templates/CircleTemplate';
import SpacedTemplate from './resume-templates/SpacedTemplate';
import GreyTemplate from './resume-templates/GreyTemplate';
import AccentTemplate from './resume-templates/AccentTemplate';
import GreenSidebarTemplate from './resume-templates/GreenSidebarTemplate';
import StripTemplate from './resume-templates/StripTemplate';
import SoftPinkTemplate from './resume-templates/SoftPinkTemplate';
import GreySidebarTemplate from './resume-templates/GreySidebarTemplate';
import OrangeTemplate from './resume-templates/OrangeTemplate';

const A4_HEIGHT_PX = 1122; // 297mm at 96dpi

export default function ResumeBuilder({ candidate, canAccessPro, onClose, onUpgrade }: {
  candidate: any;
  canAccessPro: boolean;
  onClose: () => void;
  onUpgrade?: () => void;
}) {
  const [template, setTemplate] = useState('classic');
  const [themeColor, setThemeColor] = useState('#0077B6');
  const [downloading, setDownloading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sidebarTab, setSidebarTab] = useState<'templates' | 'colors'>('templates');
  const [customColor, setCustomColor] = useState('#0077B6');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [hoverBgColor, setHoverBgColor] = useState<string | null>(null);
  const [customBgColor, setCustomBgColor] = useState('#ffffff');
  const [textColor, setTextColor] = useState('#111111');
  const [hoverTextColor, setHoverTextColor] = useState<string | null>(null);
  const [customTextColor, setCustomTextColor] = useState('#111111');
  const contentRef = useRef<HTMLDivElement>(null);

  const activeBg   = hoverBgColor   ?? bgColor;
  const activeTxt  = hoverTextColor ?? textColor;

  const BG_COLORS = [
    // Light / Neutral
    { label: 'White',         value: '#ffffff' },
    { label: 'Snow',          value: '#fafafa' },
    { label: 'Light Grey',    value: '#f3f4f6' },
    { label: 'Warm Sand',     value: '#fdf6ec' },
    { label: 'Cream',         value: '#fffbf0' },
    { label: 'Blush',         value: '#fff0f3' },
    { label: 'Lavender Mist', value: '#f5f3ff' },
    { label: 'Mint',          value: '#f0fdf4' },
    { label: 'Sky',           value: '#f0f9ff' },
    { label: 'Powder Blue',   value: '#eff6ff' },
    { label: 'Pale Rose',     value: '#fff1f2' },
    { label: 'Ivory',         value: '#fffff0' },
    { label: 'Pearl',         value: '#f8f8ff' },
    { label: 'Linen',         value: '#faf0e6' },
    { label: 'Honeydew',      value: '#f0fff4' },
    { label: 'Alice Blue',    value: '#f0f8ff' },
    // Dark
    { label: 'Midnight',      value: '#0f172a' },
    { label: 'Dark Navy',     value: '#1e3a5f' },
    { label: 'Charcoal',      value: '#1f2937' },
    { label: 'Dark Slate',    value: '#1e293b' },
    { label: 'Graphite',      value: '#374151' },
    { label: 'Dark Forest',   value: '#14532d' },
    { label: 'Deep Purple',   value: '#2e1065' },
    { label: 'Dark Teal',     value: '#134e4a' },
    { label: 'Dark Rose',     value: '#4c0519' },
    { label: 'Espresso',      value: '#1c0d00' },
    { label: 'Dark Indigo',   value: '#1e1b4b' },
    { label: 'Obsidian',      value: '#111111' },
  ];

  const TEXT_COLORS = [
    // Dark (good on light backgrounds)
    { label: 'Jet Black',   value: '#111111' },
    { label: 'Charcoal',    value: '#1f2937' },
    { label: 'Dark Grey',   value: '#374151' },
    { label: 'Graphite',    value: '#4b5563' },
    { label: 'Slate',       value: '#334155' },
    { label: 'Navy Text',   value: '#1e3a5f' },
    { label: 'Dark Teal',   value: '#134e4a' },
    { label: 'Forest',      value: '#14532d' },
    // Light (good on dark backgrounds)
    { label: 'White',       value: '#ffffff' },
    { label: 'Off-White',   value: '#f8fafc' },
    { label: 'Silver',      value: '#e2e8f0' },
    { label: 'Pale Grey',   value: '#94a3b8' },
    // Warm
    { label: 'Warm Brown',  value: '#78350f' },
    { label: 'Deep Rose',   value: '#881337' },
    { label: 'Indigo',      value: '#3730a3' },
    { label: 'Teal',        value: '#0f766e' },
  ];


  const COLOR_PRESETS = [
    { label: 'Ocean Blue',    value: '#0077B6', bg: '#e0f2fe' },
    { label: 'Slate',         value: '#334155', bg: '#f1f5f9' },
    { label: 'Emerald',       value: '#059669', bg: '#d1fae5' },
    { label: 'Rose',          value: '#be123c', bg: '#ffe4e6' },
    { label: 'Violet',        value: '#7c3aed', bg: '#ede9fe' },
    { label: 'Amber',         value: '#b45309', bg: '#fef3c7' },
    { label: 'Teal',          value: '#0d9488', bg: '#ccfbf1' },
    { label: 'Indigo',        value: '#4338ca', bg: '#e0e7ff' },
    { label: 'Coral',         value: '#e05b4b', bg: '#ffe4de' },
    { label: 'Forest',        value: '#166534', bg: '#dcfce7' },
    { label: 'Navy',          value: '#1e3a5f', bg: '#dbeafe' },
    { label: 'Bronze',        value: '#92400e', bg: '#fef3c7' },
    { label: 'Burgundy',      value: '#7f1d1d', bg: '#fee2e2' },
    { label: 'Charcoal',      value: '#111827', bg: '#f3f4f6' },
    { label: 'Midnight',      value: '#312e81', bg: '#ede9fe' },
    { label: 'Steel',         value: '#4b5563', bg: '#e5e7eb' },
  ];

  const canAccessModern = canAccessPro;

  // Editable resume data state
  const [editableData, setEditableData] = useState(() => ({
    name: candidate.name || '',
    email: candidate.email || '',
    phone: candidate.phone || '',
    location: candidate.locCity && candidate.locState
      ? `${candidate.locCity}, ${candidate.locState}`
      : (candidate.location || ''),
    headline: candidate.headline || '',
    summary: candidate.summary || '',
    skills: candidate.skillsArr || [],
    languages: candidate.languages || [],
    education: candidate.educations || [],
    experience: candidate.experiences || [],
    photoUrl: candidate.photoUrl || '',
    themeColor: themeColor,
  }));

  useEffect(() => {
    setEditableData(prev => ({ ...prev, themeColor }));
  }, [themeColor]);

  useEffect(() => { setMounted(true); }, []);

  // Detect content height and calculate pages
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const h = el.scrollHeight;
      setTotalPages(Math.max(1, Math.ceil(h / A4_HEIGHT_PX)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [editableData, template]);

  const onFieldChange = useCallback((field: string, value: any) => {
    setEditableData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleDownload = () => {
    const origTitle = document.title;
    document.title = `${editableData.name || 'Candidate'}_Resume`;
    window.print();
    document.title = origTitle;
  };

  if (!mounted) return null;

  const templateProps = { data: editableData, onFieldChange, editable: true };

  const builderContent = (
    <>
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #resume-builder-root,
          #resume-builder-root * {
            visibility: visible;
          }
          .hide-on-print, .hide-on-print * {
            display: none !important;
            visibility: hidden !important;
            height: 0 !important;
            width: 0 !important;
            overflow: hidden !important;
          }
          
          html, body {
            background: white !important;
            height: auto !important;
            overflow: visible !important;
          }
          
          #resume-builder-root {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            display: block !important;
          }

          .print-wrapper {
            display: block !important;
            overflow: visible !important;
            height: auto !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
          }

          #resume-preview-container {
            position: relative !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            display: block !important;
            align-items: flex-start !important;
            justify-content: flex-start !important;
          }
          
          #resume-preview-container > div {
            margin: 0 auto !important;
            box-shadow: none !important;
            transform: none !important;
            width: 210mm !important;
          }
          
          .page-break-marker {
            display: none !important;
          }
          @page {
            margin: 0;
            size: A4 portrait;
          }
        }
      `}</style>
      <style>{`
        #resume-tpl-host > div {
          background: ${activeBg} !important;
          transition: background 0.2s !important;
        }
        #resume-tpl-host > div * {
          color: ${activeTxt} !important;
          transition: color 0.2s !important;
        }
      `}</style>
      <div id="resume-builder-root" style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'linear-gradient(135deg, #0a0f1e 0%, #0f172a 50%, #0d1b2a 100%)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
        <div className="hide-on-print" style={{ padding: '0.75rem 2rem', background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(12px)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', flexShrink: 0, boxShadow: '0 2px 20px rgba(0,0,0,0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #00B4D8, #0077B6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,119,182,0.4)' }}>
            <FileText size={18} color="white" />
          </div>
          <div>
            <h2 style={{ color: 'white', margin: 0, fontSize: '1rem', fontWeight: 700, letterSpacing: '0.5px' }}>ATS Resume Builder</h2>
            <p style={{ color: '#64748b', margin: 0, fontSize: '0.7rem' }}>Click any field to edit live</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: '4px 12px', color: 'white', fontSize: '0.8rem' }}>
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
                style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', opacity: currentPage === 1 ? 0.3 : 1, padding: 0, display: 'flex' }}>
                <ChevronLeft size={14} /></button>
              <span>{currentPage} / {totalPages}</span>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
                style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', opacity: currentPage === totalPages ? 0.3 : 1, padding: 0, display: 'flex' }}>
                <ChevronRight size={14} /></button>
            </div>
          )}
          <button
            onClick={handleDownload}
            disabled={downloading}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'linear-gradient(135deg, #0077B6, #00B4D8)', color: 'white', border: 'none', padding: '0.5rem 1.25rem', borderRadius: '10px', cursor: downloading ? 'wait' : 'pointer', fontWeight: 700, fontSize: '0.85rem', boxShadow: '0 4px 15px rgba(0,119,182,0.4)', letterSpacing: '0.3px' }}
          >
            <Download size={15} /> {downloading ? 'Generating PDF...' : 'Download PDF'}
          </button>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '0.5rem', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="print-wrapper" style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Premium Sidebar */}
        <div className="hide-on-print" style={{ width: 320, background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(20px)', borderRight: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
          
          {/* Tab Switcher */}
          <div style={{ padding: '1rem 1rem 0 1rem', flexShrink: 0 }}>
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 4, border: '1px solid rgba(255,255,255,0.08)' }}>
              {(['templates', 'colors'] as const).map(tab => (
                <button key={tab} onClick={() => setSidebarTab(tab)} style={{
                  flex: 1, padding: '8px 0', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase',
                  background: sidebarTab === tab ? 'linear-gradient(135deg, rgba(0,119,182,0.8), rgba(0,180,216,0.6))' : 'transparent',
                  color: sidebarTab === tab ? 'white' : '#64748b',
                  boxShadow: sidebarTab === tab ? '0 2px 8px rgba(0,119,182,0.4)' : 'none',
                  transition: 'all 0.2s',
                }}>{tab === 'templates' ? '🎨 Templates' : '🎭 Colors'}</button>
              ))}
            </div>
          </div>

          {/* Colors Panel */}
          {sidebarTab === 'colors' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
              <p style={{ color: '#64748b', fontSize: '0.7rem', margin: '0 0 1rem 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Accent Color</p>
              
              {/* Live preview swatch */}
              <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: '1rem', marginBottom: '1.25rem', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: 52, height: 52, borderRadius: 14, background: themeColor, boxShadow: `0 8px 24px ${themeColor}55`, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <p style={{ color: 'white', margin: '0 0 4px 0', fontWeight: 600, fontSize: '0.9rem' }}>Current Color</p>
                    <p style={{ color: '#64748b', margin: 0, fontSize: '0.78rem', fontFamily: 'monospace' }}>{themeColor.toUpperCase()}</p>
                  </div>
                  <label style={{ cursor: 'pointer' }} title="Pick custom color">
                    <input type="color" value={themeColor} onChange={e => { setThemeColor(e.target.value); setCustomColor(e.target.value); }}
                      style={{ width: 36, height: 36, borderRadius: 8, border: 'none', cursor: 'pointer', background: 'none', padding: 0 }} />
                  </label>
                </div>
              </div>

              {/* Preset Swatches */}
              <p style={{ color: '#64748b', fontSize: '0.7rem', margin: '0 0 0.75rem 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Presets</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '1.25rem' }}>
                {COLOR_PRESETS.map(c => (
                  <button key={c.value} onClick={() => setThemeColor(c.value)} title={c.label} style={{
                    aspectRatio: '1', borderRadius: 10, background: c.value, border: themeColor === c.value ? '3px solid white' : '2px solid transparent',
                    cursor: 'pointer', boxShadow: themeColor === c.value ? `0 0 0 2px ${c.value}, 0 4px 12px ${c.value}55` : '0 2px 6px rgba(0,0,0,0.3)',
                    transition: 'all 0.15s', transform: themeColor === c.value ? 'scale(1.1)' : 'scale(1)',
                  }} />
                ))}
              </div>

              {/* Custom hex input */}
              <p style={{ color: '#64748b', fontSize: '0.7rem', margin: '0 0 0.5rem 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Custom Hex</p>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="text" value={customColor} placeholder="#0077B6"
                  onChange={e => setCustomColor(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && /^#[0-9A-Fa-f]{6}$/.test(customColor)) setThemeColor(customColor); }}
                  style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, color: 'white', padding: '8px 12px', fontSize: '0.85rem', fontFamily: 'monospace', outline: 'none' }}
                />
                <button onClick={() => { if (/^#[0-9A-Fa-f]{6}$/.test(customColor)) setThemeColor(customColor); }}
                  style={{ background: 'linear-gradient(135deg, #0077B6, #00B4D8)', border: 'none', color: 'white', padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: '0.8rem' }}>Apply</button>
              </div>
              <p style={{ color: '#475569', fontSize: '0.65rem', margin: '0.5rem 0 0 0' }}>Press Enter or click Apply to apply custom color</p>

              {/* Divider */}
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '1.25rem 0' }} />

              {/* Page Background Color */}
              <p style={{ color: '#64748b', fontSize: '0.7rem', margin: '0 0 0.75rem 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Page Background</p>

              {/* Live BG preview card */}
              <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: '1rem', marginBottom: '1.25rem', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: 52, height: 52, borderRadius: 14, background: activeBg, flexShrink: 0,
                    boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
                    border: '2px solid rgba(255,255,255,0.15)',
                    transition: 'background 0.15s'
                  }} />
                  <div style={{ flex: 1 }}>
                    <p style={{ color: 'white', margin: '0 0 4px 0', fontWeight: 600, fontSize: '0.9rem' }}>
                      {hoverBgColor ? 'Hover Preview' : 'Current BG'}
                    </p>
                    <p style={{ color: '#64748b', margin: 0, fontSize: '0.78rem', fontFamily: 'monospace' }}>{activeBg.toUpperCase()}</p>
                  </div>
                  <label style={{ cursor: 'pointer' }} title="Pick custom background">
                    <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)}
                      style={{ width: 36, height: 36, borderRadius: 8, border: 'none', cursor: 'pointer', background: 'none', padding: 0 }} />
                  </label>
                </div>
              </div>

              {/* BG Presets grid */}
              <p style={{ color: '#64748b', fontSize: '0.7rem', margin: '0 0 0.75rem 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Presets</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '0.5rem' }}>
                {BG_COLORS.map(c => (
                  <div key={c.value} style={{ position: 'relative' }}>
                    <button
                      title={c.label}
                      onMouseEnter={() => setHoverBgColor(c.value)}
                      onMouseLeave={() => setHoverBgColor(null)}
                      onClick={() => setBgColor(c.value)}
                      style={{
                        width: '100%', aspectRatio: '1', borderRadius: 10, background: c.value,
                        border: bgColor === c.value ? '3px solid #00B4D8' : '2px solid rgba(255,255,255,0.15)',
                        cursor: 'pointer',
                        boxShadow: bgColor === c.value
                          ? '0 0 0 2px rgba(0,180,216,0.5), 0 4px 12px rgba(0,0,0,0.3)'
                          : '0 2px 6px rgba(0,0,0,0.3)',
                        transition: 'all 0.15s',
                        transform: (hoverBgColor === c.value || bgColor === c.value) ? 'scale(1.12)' : 'scale(1)',
                        display: 'block',
                      }}
                    />
                    {bgColor === c.value && (
                      <div style={{ position: 'absolute', top: -4, right: -4, width: 14, height: 14, borderRadius: '50%', background: '#00B4D8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '8px', color: 'white', fontWeight: 900, boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }}>✓</div>
                    )}
                  </div>
                ))}
              </div>
              <p style={{ color: '#475569', fontSize: '0.65rem', margin: '0.5rem 0 0 0' }}>Hover to preview · Click to apply</p>

              {/* Custom BG Hex input */}
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '1rem 0 0.75rem 0' }} />
              <p style={{ color: '#64748b', fontSize: '0.7rem', margin: '0 0 0.5rem 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Custom BG Hex</p>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="text" value={customBgColor} placeholder="#ffffff"
                  onChange={e => setCustomBgColor(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && /^#[0-9A-Fa-f]{6}$/.test(customBgColor)) { setBgColor(customBgColor); setHoverBgColor(null); } }}
                  style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, color: 'white', padding: '8px 12px', fontSize: '0.85rem', fontFamily: 'monospace', outline: 'none' }}
                />
                <button
                  onClick={() => { if (/^#[0-9A-Fa-f]{6}$/.test(customBgColor)) { setBgColor(customBgColor); setHoverBgColor(null); } }}
                  style={{ background: 'linear-gradient(135deg, #0077B6, #00B4D8)', border: 'none', color: 'white', padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}
                >Apply</button>
              </div>

              {/* ── TEXT COLOR ─────────────────────────── */}
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '1.25rem 0' }} />
              <p style={{ color: '#64748b', fontSize: '0.7rem', margin: '0 0 0.75rem 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Text Color</p>

              {/* Live text color preview */}
              <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: '1rem', marginBottom: '1.25rem', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: 52, height: 52, borderRadius: 14, background: `linear-gradient(135deg, ${activeTxt}33, ${activeTxt}88)`,
                    border: `3px solid ${activeTxt}`, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '18px', color: activeTxt, fontWeight: 900, transition: 'all 0.15s'
                  }}>Aa</div>
                  <div style={{ flex: 1 }}>
                    <p style={{ color: 'white', margin: '0 0 4px 0', fontWeight: 600, fontSize: '0.9rem' }}>
                      {hoverTextColor ? 'Hover Preview' : 'Current Text'}
                    </p>
                    <p style={{ color: '#64748b', margin: 0, fontSize: '0.78rem', fontFamily: 'monospace' }}>{activeTxt.toUpperCase()}</p>
                  </div>
                  <label style={{ cursor: 'pointer' }} title="Pick custom text color">
                    <input type="color" value={textColor} onChange={e => { setTextColor(e.target.value); setCustomTextColor(e.target.value); }}
                      style={{ width: 36, height: 36, borderRadius: 8, border: 'none', cursor: 'pointer', background: 'none', padding: 0 }} />
                  </label>
                </div>
              </div>

              {/* Text color presets grid */}
              <p style={{ color: '#64748b', fontSize: '0.7rem', margin: '0 0 0.75rem 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Presets</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '0.5rem' }}>
                {TEXT_COLORS.map(c => (
                  <div key={c.value} style={{ position: 'relative' }}>
                    <button
                      title={c.label}
                      onMouseEnter={() => setHoverTextColor(c.value)}
                      onMouseLeave={() => setHoverTextColor(null)}
                      onClick={() => { setTextColor(c.value); setCustomTextColor(c.value); setHoverTextColor(null); }}
                      style={{
                        width: '100%', aspectRatio: '1', borderRadius: 10,
                        background: `linear-gradient(135deg, ${c.value}22, ${c.value}66)`,
                        border: textColor === c.value ? `3px solid #00B4D8` : `2px solid ${c.value}66`,
                        cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '13px', color: c.value, fontWeight: 900,
                        boxShadow: textColor === c.value ? '0 0 0 2px rgba(0,180,216,0.4)' : '0 2px 6px rgba(0,0,0,0.3)',
                        transition: 'all 0.15s',
                        transform: (hoverTextColor === c.value || textColor === c.value) ? 'scale(1.12)' : 'scale(1)',
                      }}
                    >Aa</button>
                    {textColor === c.value && (
                      <div style={{ position: 'absolute', top: -4, right: -4, width: 14, height: 14, borderRadius: '50%', background: '#00B4D8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '8px', color: 'white', fontWeight: 900 }}>✓</div>
                    )}
                  </div>
                ))}
              </div>
              <p style={{ color: '#475569', fontSize: '0.65rem', margin: '0.5rem 0 0.75rem 0' }}>Hover to preview · Click to apply</p>

              {/* Custom Text Hex */}
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="text" value={customTextColor} placeholder="#111111"
                  onChange={e => setCustomTextColor(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && /^#[0-9A-Fa-f]{6}$/.test(customTextColor)) { setTextColor(customTextColor); setHoverTextColor(null); } }}
                  style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, color: 'white', padding: '8px 12px', fontSize: '0.85rem', fontFamily: 'monospace', outline: 'none' }}
                />
                <button
                  onClick={() => { if (/^#[0-9A-Fa-f]{6}$/.test(customTextColor)) { setTextColor(customTextColor); setHoverTextColor(null); } }}
                  style={{ background: 'linear-gradient(135deg, #0077B6, #00B4D8)', border: 'none', color: 'white', padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}
                >Apply</button>
              </div>
            </div>
          )}

          {/* Templates Panel */}
          {sidebarTab === 'templates' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
              <p style={{ color: '#64748b', fontSize: '0.7rem', margin: '0 0 0.75rem 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Choose a Design</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            {[
              { key: 'classic', label: 'Classic', pro: false },
              { key: 'executive', label: 'Executive', pro: true },
              { key: 'technical', label: 'Technical', pro: true },
              { key: 'creative', label: 'Creative', pro: true },
              { key: 'profile', label: 'Profile', pro: true },
              { key: 'corporate', label: 'Corporate', pro: true },
              { key: 'modern', label: 'Modern', pro: true },
              { key: 'professional', label: 'Professional', pro: true },
              { key: 'minimalist', label: 'Minimalist', pro: true },
              { key: 'elegant', label: 'Elegant', pro: true },
              { key: 'manager', label: 'Manager', pro: true },
              { key: 'bold', label: 'Bold', pro: true },
              { key: 'sidebar', label: 'Sidebar', pro: true },
              { key: 'brown', label: 'Brown', pro: true },
              { key: 'circle', label: 'Circle', pro: true },
              { key: 'spaced', label: 'Spaced', pro: true },
              { key: 'grey', label: 'Grey', pro: true },
              { key: 'accent', label: 'Accent', pro: true },
              { key: 'greensidebar', label: 'Green Sidebar', pro: true },
              { key: 'strip', label: 'Strip', pro: true },
              { key: 'softpink', label: 'Soft Pink', pro: true },
              { key: 'greysidebar', label: 'Grey Sidebar', pro: true },
              { key: 'orange', label: 'Orange Line', pro: true },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => (t.pro && !canAccessModern) ? onUpgrade?.() : setTemplate(t.key)}
                style={{
                  background: template === t.key ? 'rgba(0,119,182,0.2)' : 'rgba(255,255,255,0.05)',
                  border: `2px solid ${template === t.key ? '#00B4D8' : 'rgba(255,255,255,0.1)'}`,
                  padding: '8px', borderRadius: '12px', color: 'white', textAlign: 'center',
                  cursor: (t.pro && !canAccessModern) ? 'not-allowed' : 'pointer',
                  opacity: (t.pro && !canAccessModern) ? 0.6 : 1, position: 'relative',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => { if (template !== t.key && !(t.pro && !canAccessModern)) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)'; }}
                onMouseLeave={e => { if (template !== t.key) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
              >
                {t.pro && !canAccessModern && (
                  <div style={{ position: 'absolute', top: -6, right: -6, background: '#ef4444', color: 'white', fontSize: '0.65rem', padding: '2px 6px', borderRadius: 10, fontWeight: 'bold', boxShadow: '0 2px 4px rgba(0,0,0,0.3)', zIndex: 10 }}>PRO</div>
                )}
                
                {/* CSS Thumbnail Box */}
                <div style={{ width: '100%', aspectRatio: '1 / 1.3', background: 'white', borderRadius: '4px', overflow: 'hidden', position: 'relative', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>
                  {t.key === 'classic' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '8%', height: '100%', boxSizing: 'border-box' }}>
                      <div style={{ width: '30%', height: '10%', background: '#ccc', margin: '0 auto', borderRadius: '50%' }} />
                      <div style={{ width: '60%', height: '4%', background: '#333', margin: '0 auto' }} />
                      <div style={{ width: '80%', height: '2%', background: '#999', margin: '0 auto' }} />
                      <div style={{ width: '100%', height: '1px', background: '#eee' }} />
                      <div style={{ width: '40%', height: '4%', background: '#333' }} />
                      <div style={{ width: '100%', height: '15%', background: '#eee' }} />
                      <div style={{ width: '40%', height: '4%', background: '#333' }} />
                      <div style={{ width: '100%', height: '15%', background: '#eee' }} />
                    </div>
                  )}
                  {t.key === 'executive' && (
                    <div style={{ padding: '8%', border: '2px solid #ddd', height: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '6%' }}>
                      <div style={{ width: '70%', height: '6%', background: '#000', margin: '0 auto' }} />
                      <div style={{ width: '40%', height: '4%', background: '#666', margin: '0 auto' }} />
                      <div style={{ width: '100%', height: '1px', background: '#ccc' }} />
                      <div style={{ width: '100%', height: '15%', background: '#eee' }} />
                      <div style={{ width: '100%', height: '1px', background: '#ccc' }} />
                      <div style={{ width: '100%', height: '20%', background: '#eee' }} />
                    </div>
                  )}
                  {t.key === 'technical' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box' }}>
                      <div style={{ width: '80%', height: '8%', background: '#111' }} />
                      <div style={{ width: '50%', height: '4%', background: '#444' }} />
                      <div style={{ width: '100%', height: '2px', background: '#a3713f' }} />
                      <div style={{ width: '100%', height: '12%', background: '#eee' }} />
                      <div style={{ display: 'flex', gap: '10%', height: '20%' }}>
                        <div style={{ width: '45%', height: '100%', background: '#eee' }} />
                        <div style={{ width: '45%', height: '100%', background: '#eee' }} />
                      </div>
                      <div style={{ width: '100%', height: '20%', background: '#eee' }} />
                    </div>
                  )}
                  {t.key === 'creative' && (
                    <div style={{ display: 'flex', height: '100%' }}>
                      <div style={{ width: '35%', background: '#f8fafc', padding: '10%', display: 'flex', flexDirection: 'column', gap: '8%', borderRight: '1px solid #e2e8f0', boxSizing: 'border-box' }}>
                        <div style={{ width: '100%', height: '15%', background: '#1e293b' }} />
                        <div style={{ width: '80%', height: '5%', background: '#94a3b8' }} />
                        <div style={{ width: '100%', height: '40%', background: '#cbd5e1' }} />
                      </div>
                      <div style={{ width: '65%', padding: '10%', display: 'flex', flexDirection: 'column', gap: '8%', boxSizing: 'border-box' }}>
                        <div style={{ width: '60%', height: '6%', background: '#94a3b8' }} />
                        <div style={{ width: '100%', height: '2px', background: '#64748b' }} />
                        <div style={{ width: '100%', height: '25%', background: '#eee' }} />
                        <div style={{ width: '100%', height: '2px', background: '#64748b' }} />
                        <div style={{ width: '100%', height: '25%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'profile' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box' }}>
                      <div style={{ display: 'flex', gap: '10%', height: '25%' }}>
                        <div style={{ width: '30%', height: '100%', background: '#cbd5e1', borderRadius: '4px' }} />
                        <div style={{ width: '60%', display: 'flex', flexDirection: 'column', gap: '15%', justifyContent: 'center' }}>
                          <div style={{ width: '100%', height: '25%', background: '#111' }} />
                          <div style={{ width: '70%', height: '15%', background: '#555' }} />
                        </div>
                      </div>
                      <div style={{ width: '50%', height: '4%', background: '#111' }} />
                      <div style={{ width: '100%', height: '15%', background: '#eee' }} />
                      <div style={{ width: '50%', height: '4%', background: '#111' }} />
                      <div style={{ width: '100%', height: '25%', background: '#eee' }} />
                    </div>
                  )}
                  {t.key === 'corporate' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box' }}>
                      <div style={{ width: '60%', height: '6%', background: '#111', margin: '0 auto' }} />
                      <div style={{ width: '40%', height: '3%', background: '#555', margin: '0 auto' }} />
                      <div style={{ width: '100%', height: '1px', background: '#000' }} />
                      <div style={{ width: '100%', height: '15%', background: '#eee' }} />
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '5%', height: '15%' }}>
                        <div style={{ background: '#eee' }} />
                        <div style={{ background: '#eee' }} />
                        <div style={{ background: '#eee' }} />
                      </div>
                      <div style={{ width: '100%', height: '25%', background: '#eee' }} />
                    </div>
                  )}
                  {t.key === 'modern' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', height: '20%' }}>
                        <div style={{ width: '60%', background: '#111' }} />
                        <div style={{ width: '30%', background: '#ccc' }} />
                      </div>
                      <div style={{ width: '30%', height: '8%', background: '#222', borderRadius: '2px' }} />
                      <div style={{ width: '100%', height: '15%', background: '#eee' }} />
                      <div style={{ width: '30%', height: '8%', background: '#222', borderRadius: '2px' }} />
                      <div style={{ width: '100%', height: '20%', background: '#eee' }} />
                    </div>
                  )}
                  {t.key === 'professional' && (
                    <div style={{ padding: '10%', border: '1px solid #ddd', borderRadius: '4px', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box' }}>
                      <div style={{ width: '50%', height: '10%', background: '#1e3a8a' }} />
                      <div style={{ width: '100%', height: '1px', background: '#1e3a8a' }} />
                      <div style={{ display: 'flex', gap: '5%', height: '70%' }}>
                        <div style={{ width: '35%', background: '#eee' }} />
                        <div style={{ width: '60%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'minimalist' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box' }}>
                      <div style={{ width: '100%', height: '2px', background: '#111' }} />
                      <div style={{ width: '60%', height: '10%', background: '#333' }} />
                      <div style={{ width: '100%', height: '2px', background: '#111' }} />
                      <div style={{ display: 'flex', gap: '5%', height: '20%' }}>
                        <div style={{ width: '30%', background: '#333' }} />
                        <div style={{ width: '65%', background: '#eee' }} />
                      </div>
                      <div style={{ width: '100%', height: '1px', background: '#ddd' }} />
                      <div style={{ display: 'flex', gap: '5%', height: '30%' }}>
                        <div style={{ width: '30%', background: '#333' }} />
                        <div style={{ width: '65%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'elegant' && (
                    <div style={{ padding: '10%', border: '1px solid #ddd', borderRadius: '4px', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box' }}>
                      <div style={{ width: '50%', height: '10%', background: '#444' }} />
                      <div style={{ display: 'flex', gap: '5%', height: '70%' }}>
                        <div style={{ width: '60%', background: '#eee' }} />
                        <div style={{ width: '35%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'manager' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd' }}>
                      <div style={{ display: 'flex', gap: '5%', height: '20%' }}>
                        <div style={{ width: '30%', background: '#ccc' }} />
                        <div style={{ width: '65%', background: '#111' }} />
                      </div>
                      <div style={{ width: '40%', height: '6%', background: '#111', borderBottom: '1px solid #ccc' }} />
                      <div style={{ width: '100%', height: '10%', background: '#eee' }} />
                      <div style={{ display: 'flex', gap: '5%', height: '40%' }}>
                        <div style={{ width: '35%', background: '#eee' }} />
                        <div style={{ width: '60%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'bold' && (
                    <div style={{ padding: '10%', border: '1px solid #ddd', borderRadius: '4px', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box' }}>
                      <div style={{ width: '100%', height: '25%', background: '#111' }} />
                      <div style={{ display: 'flex', gap: '5%', height: '65%' }}>
                        <div style={{ width: '35%', background: '#ccc' }} />
                        <div style={{ width: '60%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'sidebar' && (
                    <div style={{ display: 'flex', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd', overflow: 'hidden', borderRadius: '4px' }}>
                      <div style={{ width: '35%', background: '#2c3e50', padding: '10%' }}>
                        <div style={{ width: '60%', aspectRatio: '1', borderRadius: '50%', background: '#fff', margin: '0 auto 10% auto' }} />
                        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.5)', marginBottom: '10%' }} />
                      </div>
                      <div style={{ width: '65%', padding: '10%', background: '#fff' }}>
                        <div style={{ width: '80%', height: '10%', background: '#2c3e50', marginBottom: '10%' }} />
                        <div style={{ width: '100%', height: '20%', background: '#eee', marginBottom: '10%' }} />
                        <div style={{ width: '100%', height: '30%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'brown' && (
                    <div style={{ display: 'flex', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd', overflow: 'hidden', borderRadius: '4px' }}>
                      <div style={{ width: '35%', background: '#4a3b32', padding: '20% 10% 10% 10%', position: 'relative' }}>
                        <div style={{ position: 'absolute', top: '5%', left: '5%', width: '30%', aspectRatio: '1', borderRadius: '50%', background: '#fff' }} />
                        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.5)', marginTop: '20%', marginBottom: '10%' }} />
                      </div>
                      <div style={{ width: '65%', background: '#fff' }}>
                        <div style={{ width: '100%', height: '20%', background: '#a08573' }} />
                        <div style={{ padding: '10%' }}>
                          <div style={{ width: '100%', height: '50%', borderLeft: '2px solid #ccc' }} />
                        </div>
                      </div>
                    </div>
                  )}
                  {t.key === 'circle' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', height: '20%', borderBottom: '1px solid #eee' }}>
                        <div style={{ width: '60%', background: '#111' }} />
                        <div style={{ width: '20%', aspectRatio: '1', borderRadius: '50%', background: '#ccc' }} />
                      </div>
                      <div style={{ display: 'flex', gap: '5%', height: '65%' }}>
                        <div style={{ width: '60%', borderLeft: '1px solid #ccc' }} />
                        <div style={{ width: '35%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'spaced' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd' }}>
                      <div style={{ width: '100%', height: '15%', background: '#222', borderBottom: '1px solid #ddd' }} />
                      <div style={{ display: 'flex', gap: '5%', height: '70%' }}>
                        <div style={{ width: '35%', background: '#eee' }} />
                        <div style={{ width: '60%', borderLeft: '1px solid #ccc' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'grey' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd' }}>
                      <div style={{ width: '100%', height: '20%', borderBottom: '1px solid #ddd' }}>
                        <div style={{ width: '60%', height: '40%', background: '#555', marginBottom: '5%' }} />
                        <div style={{ width: '100%', height: '10%', background: '#eee' }} />
                      </div>
                      <div style={{ display: 'flex', gap: '5%', height: '70%' }}>
                        <div style={{ width: '60%', borderLeft: '1px solid #ccc' }} />
                        <div style={{ width: '35%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'accent' && (
                    <div style={{ padding: '10%', display: 'flex', flexDirection: 'column', gap: '6%', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd', background: '#fafafa' }}>
                      <div style={{ display: 'flex', height: '25%', gap: '10%' }}>
                        <div style={{ width: '60%', height: '100%', borderLeft: '4px solid #c18b76', paddingLeft: '5%' }}>
                          <div style={{ width: '80%', height: '40%', background: '#111', marginBottom: '10%' }} />
                          <div style={{ width: '50%', height: '20%', background: '#c18b76' }} />
                        </div>
                        <div style={{ width: '25%', aspectRatio: '1', borderRadius: '50%', background: '#cbd5e1' }} />
                      </div>
                      <div style={{ width: '100%', height: '15%', background: '#dbeafe', borderRadius: '4px' }} />
                      <div style={{ display: 'flex', gap: '5%', height: '45%' }}>
                        <div style={{ width: '55%', background: '#eee' }} />
                        <div style={{ width: '40%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'greensidebar' && (
                    <div style={{ display: 'flex', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd', overflow: 'hidden', borderRadius: '4px' }}>
                      <div style={{ width: '35%', background: '#1e3f42', padding: '10%', borderTopRightRadius: '10px', borderBottomRightRadius: '10px' }}>
                        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.5)', marginBottom: '20%' }} />
                        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.5)', marginBottom: '20%' }} />
                        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.5)' }} />
                      </div>
                      <div style={{ width: '65%', padding: '10%', background: '#fff' }}>
                        <div style={{ width: '80%', height: '15%', background: '#111', marginBottom: '10%' }} />
                        <div style={{ width: '100%', height: '20%', background: '#eee', marginBottom: '10%' }} />
                        <div style={{ width: '100%', height: '30%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'strip' && (
                    <div style={{ display: 'flex', gap: '5%', padding: '10%', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd' }}>
                      <div style={{ width: '60%', background: '#fff' }}>
                        <div style={{ width: '80%', height: '20%', background: '#333', marginBottom: '15%' }} />
                        <div style={{ width: '100%', height: '60%', background: '#eee' }} />
                      </div>
                      <div style={{ width: '35%', borderLeft: '4px solid #e5e5e5', paddingLeft: '5%' }}>
                        <div style={{ width: '100%', height: '100%', background: '#fff' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'softpink' && (
                    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd', overflow: 'hidden' }}>
                      <div style={{ height: '20%', background: '#fff', borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ width: '60%', height: '40%', background: '#333' }} />
                      </div>
                      <div style={{ display: 'flex', height: '80%' }}>
                        <div style={{ width: '35%', background: '#ecdfe0', padding: '10%' }}>
                          <div style={{ width: '100%', height: '4px', background: 'rgba(0,0,0,0.2)', marginBottom: '20%' }} />
                          <div style={{ width: '100%', height: '4px', background: 'rgba(0,0,0,0.2)' }} />
                        </div>
                        <div style={{ width: '65%', padding: '10%', background: '#fff' }}>
                          <div style={{ width: '100%', height: '20%', background: '#eee', marginBottom: '10%' }} />
                          <div style={{ width: '100%', height: '60%', background: '#eee' }} />
                        </div>
                      </div>
                    </div>
                  )}
                  {t.key === 'greysidebar' && (
                    <div style={{ display: 'flex', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd', overflow: 'hidden', borderRadius: '4px' }}>
                      <div style={{ width: '38%', background: '#d4d4d4' }}>
                        <div style={{ width: '100%', height: '25%', background: '#666' }} />
                        <div style={{ padding: '10%' }}>
                          <div style={{ width: '80%', height: '4px', background: '#999', marginBottom: '20%' }} />
                          <div style={{ width: '100%', height: '4px', background: '#999' }} />
                        </div>
                      </div>
                      <div style={{ width: '62%', padding: '10%', background: '#fff' }}>
                        <div style={{ width: '100%', height: '20%', background: '#eee', marginBottom: '10%' }} />
                        <div style={{ width: '100%', height: '50%', background: '#eee' }} />
                      </div>
                    </div>
                  )}
                  {t.key === 'orange' && (
                    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box', border: '1px solid #ddd', overflow: 'hidden', padding: '10%' }}>
                      <div style={{ display: 'flex', gap: '10%', height: '20%', marginBottom: '10%' }}>
                        <div style={{ width: '50%', height: '50%', background: '#222' }} />
                        <div style={{ width: '40%', height: '80%', background: '#eee', borderBottom: '2px solid #c25330' }} />
                      </div>
                      <div style={{ width: '100%', height: '15%', background: '#eee', marginBottom: '10%' }} />
                      <div style={{ width: '30%', height: '5%', background: '#c25330', marginBottom: '5%' }} />
                      <div style={{ width: '100%', height: '30%', background: '#eee' }} />
                    </div>
                  )}
                </div>

                <strong style={{ fontSize: '0.8rem', letterSpacing: '0.5px' }}>{t.label}</strong>
              </button>
            ))}
          </div>

          {/* Page Info */}
          <div style={{ marginTop: '1.5rem', padding: '0.75rem', background: 'rgba(0,180,216,0.08)', borderRadius: 10, border: '1px solid rgba(0,180,216,0.15)' }}>
            <div style={{ color: '#00B4D8', fontSize: '0.7rem', fontWeight: 700, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '1px' }}>📄 Pages</div>
            <div style={{ color: 'white', fontSize: '1.5rem', fontWeight: 800 }}>{totalPages}</div>
            <div style={{ color: '#64748b', fontSize: '0.7rem' }}>
              {totalPages === 1 ? 'Content fits one page ✅' : `Content spans ${totalPages} pages`}
            </div>
          </div>
        </div>
          )}
        </div>

        {/* Preview Area */}
        <div className="print-wrapper" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'linear-gradient(135deg, #1e293b, #0f172a)', gap: '1.5rem', padding: '2rem' }}>
          {/* Active color strip at top */}
          <div style={{ width: '210mm', height: '3px', borderRadius: 999, background: `linear-gradient(90deg, ${themeColor}, ${themeColor}88)`, flexShrink: 0, boxShadow: `0 2px 12px ${themeColor}66` }} />
          {/* Resume Preview */}
          <div id="resume-preview-container" className="print-wrapper" style={{ flex: 1, display: 'flex', justifyContent: 'center', width: '100%', position: 'relative' }}>
          <div
            ref={contentRef}
            style={{ width: '210mm', boxShadow: `0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)`, position: 'relative', borderRadius: '4px', overflow: 'hidden' }}
          >
            {/* Template host — CSS !important injection targets this div's first child */}
            <div id="resume-tpl-host" style={{ minHeight: '100%', display: 'contents' }}>
            {template === 'classic' && <ClassicTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'executive' && <ExecutiveTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'technical' && <TechnicalTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'creative' && <CreativeTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'profile' && <ProfileTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'corporate' && <CorporateTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'modern' && <ModernTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'professional' && <ProfessionalTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'minimalist' && <MinimalistTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'elegant' && <ElegantTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'manager' && <ManagerTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'bold' && <BoldTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'sidebar' && <SidebarTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'brown' && <BrownTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'circle' && <CircleTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'spaced' && <SpacedTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'grey' && <GreyTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'accent' && <AccentTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'greensidebar' && <GreenSidebarTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'strip' && <StripTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'softpink' && <SoftPinkTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'greysidebar' && <GreySidebarTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            {template === 'orange' && <OrangeTemplate data={editableData} onFieldChange={onFieldChange} editable />}
            </div> {/* end resume-tpl-host */}

            {/* Page break markers */}
            {totalPages > 1 && Array.from({ length: totalPages - 1 }).map((_, i) => (
              <div
                key={i}
                className="page-break-marker"
                style={{
                  position: 'absolute',
                  top: `${(i + 1) * A4_HEIGHT_PX}px`,
                  left: 0, right: 0,
                  height: '2px',
                  background: 'repeating-linear-gradient(90deg, #ef4444 0, #ef4444 8px, transparent 8px, transparent 16px)',
                  zIndex: 10,
                  pointerEvents: 'none',
                }}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="hide-on-print" style={{ color: '#64748b', fontSize: '0.8rem', textAlign: 'center', background: 'rgba(255,255,255,0.7)', padding: '6px 16px', borderRadius: 8 }}>
              🔴 Red dashed line = page break. Content will print on {totalPages} pages.
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
    </>
  );

  return createPortal(builderContent, document.body);
}
