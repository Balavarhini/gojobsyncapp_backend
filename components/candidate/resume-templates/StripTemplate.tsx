import React, { useRef } from 'react';
import { ResumeData } from './ClassicTemplate';

function EditableField({ value, onChange, editable, multiline = false, style = {}, placeholder = 'Click to edit...' }: { value: string; onChange?: (val: string) => void; editable?: boolean; multiline?: boolean; style?: React.CSSProperties; placeholder?: string; }) {
  const ref = useRef<HTMLSpanElement>(null);
  if (!editable) return <span style={style}>{value}</span>;
  return (
    <span
      ref={ref} contentEditable suppressContentEditableWarning
      onBlur={e => onChange?.(e.currentTarget.textContent || '')}
      style={{ outline: 'none', borderRadius: 3, cursor: 'text', minWidth: 40, display: 'inline-block', ...style }} data-placeholder={placeholder}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(0,119,182,0.08)'; (e.currentTarget as HTMLElement).style.outline = '1px dashed #0077B6'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ''; (e.currentTarget as HTMLElement).style.outline = 'none'; }}
      onFocus={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(0,119,182,0.12)'; (e.currentTarget as HTMLElement).style.outline = '2px solid #0077B6'; }}
    >{value}</span>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button onClick={onClick} className="hide-on-print" style={{ background: 'none', border: '1px dashed #555', color: '#555', fontSize: '9pt', padding: '2px 8px', borderRadius: 4, cursor: 'pointer', marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>+ {label}</button>;
}

function DelButton({ onClick }: { onClick: () => void }) {
  return <button onClick={onClick} className="hide-on-print" style={{ background: '#fee2e2', border: 'none', color: '#dc2626', fontSize: '9pt', padding: '1px 5px', borderRadius: 4, cursor: 'pointer', marginLeft: 6, lineHeight: 1 }}>✕</button>;
}

export default function StripTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const theme = data.themeColor || '#e5e5e5';
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  const Header = ({ title }: { title: string }) => (
    <div style={{ fontSize: '11pt', fontWeight: 600, color: '#111', textTransform: 'uppercase', marginBottom: '4mm', letterSpacing: '1px' }}>
      {title}
    </div>
  );

  return (
    <div style={{ fontFamily: '"Montserrat", "Arial", sans-serif', color: '#333', lineHeight: 1.5, background: 'white', padding: '15mm', minHeight: '100%', boxSizing: 'border-box' }}>
      <div style={{ border: '1px solid #ddd', borderRadius: '12px', padding: '10mm', height: '100%', display: 'flex', gap: '8mm' }}>
        
        {/* Left Column */}
        <div style={{ width: '60%' }}>
          
          <div style={{ marginBottom: '10mm' }}>
            <h1 style={{ margin: '0 0 4px 0', fontSize: '32pt', fontWeight: 400, color: '#333', textTransform: 'uppercase', lineHeight: 1 }}>
              <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="YOUR NAME" />
            </h1>
            <h2 style={{ margin: '8px 0 0 0', fontSize: '11pt', fontWeight: 400, color: '#555', letterSpacing: '2px', textTransform: 'uppercase' }}>
              <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="Professional Title" />
            </h2>
          </div>

          <div style={{ marginBottom: '10mm' }}>
            <Header title="About Me" />
            <div style={{ fontSize: '9.5pt', textAlign: 'justify', color: '#555', lineHeight: 1.6 }}>
              <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
            </div>
          </div>

          <div>
            <Header title="Experience" />
            {data.experience?.map((exp, i) => (
              <div key={i} style={{ marginBottom: '6mm', position: 'relative' }}>
                {editable && <DelButton onClick={() => delArr('experience', i)} />}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '2px' }}>
                  <div style={{ fontWeight: 600, fontSize: '10.5pt', color: '#111' }}>
                    <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />
                  </div>
                  <div style={{ fontSize: '9pt', color: '#333', fontWeight: 600, letterSpacing: '1px' }}>
                    <EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> - {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}
                  </div>
                </div>
                <div style={{ fontSize: '9.5pt', color: '#444', marginBottom: '2mm' }}>
                  <EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} />
                </div>
                <div style={{ fontSize: '9.5pt', color: '#555', textAlign: 'justify' }}>
                  <EditableField value={exp.description || ''} onChange={v => updateArr('experience', i, 'description', v)} editable={editable} multiline style={{ display: 'block' }} />
                </div>
              </div>
            ))}
            {editable && <AddButton label="Add Experience" onClick={() => onFieldChange?.('experience', [...data.experience, { company: 'Company', role: 'Role', from: 'Year', to: '', current: true }])} />}
          </div>
        </div>

        {/* Right Column with grey strip */}
        <div style={{ width: '40%', position: 'relative', paddingTop: '30mm' }}>
          
          {/* Decorative Strip */}
          <div style={{ position: 'absolute', top: '-10mm', left: 0, width: '4mm', height: '40mm', background: theme }} />

          {/* Contact details absolute positioned next to strip */}
          <div style={{ position: 'absolute', top: '-10mm', left: '10mm', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '9pt', color: '#444' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{ fontSize: '12pt' }}>📞</span> <EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="Phone" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{ fontSize: '12pt' }}>✉️</span> <EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="Email" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12pt' }}>📍</span> <EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="Location" />
            </div>
          </div>

          <div style={{ marginBottom: '8mm', borderLeft: '1px solid #ddd', paddingLeft: '6mm' }}>
            <Header title="Education" />
            {data.education?.map((edu, i) => (
              <div key={i} style={{ marginBottom: '4mm', position: 'relative' }}>
                {editable && <DelButton onClick={() => delArr('education', i)} />}
                <div style={{ fontWeight: 600, fontSize: '9.5pt', color: '#111' }}><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></div>
                <div style={{ fontSize: '9pt', color: '#555' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
                <div style={{ fontSize: '9pt', color: '#888', marginTop: '2px' }}><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></div>
              </div>
            ))}
            {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
          </div>

          <div style={{ marginBottom: '8mm', borderLeft: '1px solid #ddd', paddingLeft: '6mm' }}>
            <Header title="Skills" />
            <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '9.5pt', color: '#555' }}>
              {data.skills?.map((s, i) => (
                <li key={i} style={{ marginBottom: '2px', position: 'relative' }}>
                  <EditableField value={s} onChange={v => { const n = [...data.skills]; n[i] = v; onFieldChange?.('skills', n); }} editable={editable} />
                  {editable && <DelButton onClick={() => onFieldChange?.('skills', data.skills.filter((_, idx) => idx !== i))} />}
                </li>
              ))}
            </ul>
            {editable && <AddButton label="Add Skill" onClick={() => onFieldChange?.('skills', [...data.skills, 'New Skill'])} />}
          </div>

          {data.languages && data.languages.length > 0 && (
            <div style={{ borderLeft: '1px solid #ddd', paddingLeft: '6mm' }}>
              <Header title="Language" />
              <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '9.5pt', color: '#555' }}>
                {data.languages.map((l, i) => (
                  <li key={i} style={{ marginBottom: '2px' }}>
                    <EditableField value={l.language} onChange={v => updateArr('languages', i, 'language', v)} editable={editable} />
                  </li>
                ))}
              </ul>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
