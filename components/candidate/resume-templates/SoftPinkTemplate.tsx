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
  return <button onClick={onClick} className="hide-on-print" style={{ background: 'rgba(255,255,255,0.4)', border: '1px dashed #555', color: '#555', fontSize: '9pt', padding: '2px 8px', borderRadius: 4, cursor: 'pointer', marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>+ {label}</button>;
}

function DelButton({ onClick }: { onClick: () => void }) {
  return <button onClick={onClick} className="hide-on-print" style={{ background: '#fee2e2', border: 'none', color: '#dc2626', fontSize: '9pt', padding: '1px 5px', borderRadius: 4, cursor: 'pointer', marginLeft: 6, lineHeight: 1 }}>✕</button>;
}

export default function SoftPinkTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const theme = data.themeColor || '#ecdfe0';
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  const Header = ({ title }: { title: string }) => (
    <div style={{ fontSize: '11pt', fontWeight: 600, color: '#333', letterSpacing: '4px', textTransform: 'uppercase', marginBottom: '6mm' }}>
      {title}
    </div>
  );

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', color: '#333', lineHeight: 1.5, background: 'white', minHeight: '100%', boxSizing: 'border-box' }}>
      
      {/* Top Header */}
      <div style={{ padding: '15mm', textAlign: 'center', position: 'relative', borderBottom: '1px solid #eee' }}>
        
        {/* Decorative Watermark Initials (derived from name) */}
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '120pt', fontWeight: 100, color: 'rgba(236,223,224,0.3)', fontFamily: '"Brush Script MT", cursive', zIndex: 1, pointerEvents: 'none' }}>
          {data.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
        </div>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <h1 style={{ margin: '0 0 8px 0', fontSize: '32pt', fontWeight: 700, color: '#333', textTransform: 'uppercase', letterSpacing: '8px' }}>
            <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="YOUR NAME" />
          </h1>
          <h2 style={{ margin: 0, fontSize: '12pt', fontWeight: 500, color: '#555', letterSpacing: '4px', textTransform: 'uppercase' }}>
            <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="Professional Title" />
          </h2>
        </div>
      </div>

      <div style={{ display: 'flex' }}>
        
        {/* Left Column */}
        <div style={{ width: '35%', background: theme, padding: '10mm', color: '#444' }}>
          
          <div style={{ marginBottom: '10mm' }}>
            <Header title="Contact" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '9pt', color: '#555' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12pt' }}>📞</span> <EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="Phone" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12pt' }}>✉️</span> <EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="Email" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12pt' }}>📍</span> <EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="Location" />
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '10mm' }}>
            <Header title="Education" />
            {data.education?.map((edu, i) => (
              <div key={i} style={{ marginBottom: '6mm', position: 'relative' }}>
                {editable && <DelButton onClick={() => delArr('education', i)} />}
                <div style={{ fontWeight: 600, fontSize: '9.5pt', color: '#333', textTransform: 'uppercase' }}><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></div>
                <div style={{ fontSize: '9pt', color: '#555', marginTop: '2px' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
                <div style={{ fontSize: '9pt', color: '#666', fontWeight: 600, marginTop: '2px' }}><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></div>
              </div>
            ))}
            {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
          </div>

          <div style={{ marginBottom: '10mm' }}>
            <Header title="Skills" />
            <ul style={{ margin: 0, paddingLeft: '0', fontSize: '9.5pt', color: '#555', listStyleType: 'none', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {data.skills?.map((s, i) => (
                <li key={i} style={{ position: 'relative' }}>
                  <EditableField value={s} onChange={v => { const n = [...data.skills]; n[i] = v; onFieldChange?.('skills', n); }} editable={editable} />
                  {editable && <DelButton onClick={() => onFieldChange?.('skills', data.skills.filter((_, idx) => idx !== i))} />}
                </li>
              ))}
            </ul>
            {editable && <AddButton label="Add Skill" onClick={() => onFieldChange?.('skills', [...data.skills, 'New Skill'])} />}
          </div>
        </div>

        {/* Right Column */}
        <div style={{ width: '65%', padding: '10mm 15mm' }}>
          
          <div style={{ marginBottom: '10mm' }}>
            <Header title="Summary" />
            <div style={{ fontSize: '9.5pt', textAlign: 'justify', color: '#555', lineHeight: 1.6 }}>
              <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
            </div>
          </div>

          <div>
            <Header title="Experience" />
            <div>
              {data.experience?.map((exp, i) => (
                <div key={i} style={{ marginBottom: '8mm', position: 'relative' }}>
                  {editable && <DelButton onClick={() => delArr('experience', i)} />}
                  <div style={{ fontWeight: 600, fontSize: '10.5pt', color: '#333', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />
                  </div>
                  <div style={{ fontSize: '9.5pt', color: '#666', marginTop: '2px' }}>
                    <EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} />
                  </div>
                  <div style={{ fontSize: '9.5pt', color: '#111', fontWeight: 600, marginTop: '2px', marginBottom: '4mm' }}>
                    <EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> - {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}
                  </div>
                  <div style={{ fontSize: '9.5pt', color: '#555', textAlign: 'justify' }}>
                    <EditableField value={exp.description || ''} onChange={v => updateArr('experience', i, 'description', v)} editable={editable} multiline style={{ display: 'block' }} />
                  </div>
                </div>
              ))}
              {editable && <AddButton label="Add Experience" onClick={() => onFieldChange?.('experience', [...data.experience, { company: 'Company', role: 'Role', from: 'Year', to: '', current: true }])} />}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
