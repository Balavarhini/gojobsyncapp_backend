import React, { useRef } from 'react';
import { ResumeData } from './ClassicTemplate';

/* Editable Elements */
function EditableField({
  value, onChange, editable, multiline = false, style = {}, placeholder = 'Click to edit...'
}: {
  value: string; onChange?: (val: string) => void; editable?: boolean; multiline?: boolean; style?: React.CSSProperties; placeholder?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  if (!editable) return <span style={style}>{value}</span>;
  const hoverStyle: React.CSSProperties = { outline: 'none', borderRadius: 3, cursor: 'text', minWidth: 40, display: 'inline-block', ...style };
  return (
    <span
      ref={ref} contentEditable suppressContentEditableWarning
      onBlur={e => onChange?.(e.currentTarget.textContent || '')}
      style={hoverStyle} data-placeholder={placeholder}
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

export default function CreativeTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const theme = data.themeColor || '#64748b'; // Slate gray
  
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  const nameParts = data.name ? data.name.split(' ') : ['Your', 'Name'];
  const fn = nameParts[0];
  const ln = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', color: '#333', lineHeight: 1.6, background: 'white', minHeight: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', height: '100%', minHeight: '297mm' }}>
        
        {/* Left Column */}
        <div style={{ width: '35%', background: '#f8fafc', padding: '12mm 8mm', borderRight: '1px solid #e2e8f0' }}>
          <h1 style={{ margin: '0 0 15mm 0', fontSize: '32pt', fontWeight: 800, textTransform: 'uppercase', lineHeight: 1.1, color: '#1e293b' }}>
            <EditableField value={fn} onChange={v => onFieldChange?.('name', v + ' ' + ln)} editable={editable} placeholder="First" /><br/>
            <EditableField value={ln} onChange={v => onFieldChange?.('name', fn + ' ' + v)} editable={editable} placeholder="Last" />
          </h1>

          <h2 style={{ fontSize: '14pt', fontWeight: 700, color: '#334155', borderBottom: '2px solid #cbd5e1', paddingBottom: '4px', marginBottom: '4mm' }}>Summary</h2>
          <div style={{ fontSize: '9.5pt', color: '#475569', marginBottom: '10mm', textAlign: 'justify' }}>
            <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
          </div>

          <h2 style={{ fontSize: '14pt', fontWeight: 700, color: '#334155', borderBottom: '2px solid #cbd5e1', paddingBottom: '4px', marginBottom: '4mm' }}>Skills</h2>
          <ul style={{ paddingLeft: '16px', margin: 0, fontSize: '9.5pt', color: '#475569' }}>
            {data.skills?.map((s, i) => (
              <li key={i} style={{ marginBottom: '2mm', position: 'relative' }}>
                <EditableField value={s} onChange={v => { const n = [...data.skills]; n[i] = v; onFieldChange?.('skills', n); }} editable={editable} />
                {editable && <DelButton onClick={() => onFieldChange?.('skills', data.skills.filter((_, idx) => idx !== i))} />}
              </li>
            ))}
          </ul>
          {editable && <AddButton label="Add Skill" onClick={() => onFieldChange?.('skills', [...data.skills, 'New Skill'])} />}
        </div>

        {/* Right Column */}
        <div style={{ width: '65%', padding: '12mm 10mm' }}>
          <div style={{ marginBottom: '12mm' }}>
            <h2 style={{ margin: '0 0 4mm 0', fontSize: '14pt', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '2px', color: '#94a3b8' }}>
              <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="Job Title" />
            </h2>
            <div style={{ fontSize: '10pt', color: '#0f172a', display: 'flex', flexDirection: 'column', gap: '1mm' }}>
              <span><EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="Phone" /></span>
              <span><EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="Email" /></span>
              <span><EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="Location" /></span>
            </div>
          </div>

          <h2 style={{ fontSize: '16pt', fontWeight: 700, color: theme, borderBottom: `2px solid ${theme}`, paddingBottom: '4px', marginBottom: '6mm' }}>Education</h2>
          <div style={{ marginBottom: '10mm' }}>
            {data.education?.map((edu, i) => (
              <div key={i} style={{ marginBottom: '4mm', position: 'relative' }}>
                {editable && <DelButton onClick={() => delArr('education', i)} />}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '10.5pt', color: '#1e293b' }}>
                  <span><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></span>
                  <span><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></span>
                </div>
                <div style={{ fontSize: '10pt', color: '#64748b' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
              </div>
            ))}
            {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
          </div>

          <h2 style={{ fontSize: '16pt', fontWeight: 700, color: theme, borderBottom: `2px solid ${theme}`, paddingBottom: '4px', marginBottom: '6mm' }}>Experience</h2>
          <div>
            {data.experience?.map((exp, i) => (
              <div key={i} style={{ marginBottom: '6mm', position: 'relative' }}>
                {editable && <DelButton onClick={() => delArr('experience', i)} />}
                <div style={{ fontWeight: 600, fontSize: '11pt', color: '#1e293b' }}>
                  <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} /> | <EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} />
                </div>
                <div style={{ fontSize: '9.5pt', color: '#94a3b8', marginBottom: '2mm' }}>
                  <EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> - {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}
                </div>
                <div style={{ fontSize: '10pt', color: '#475569' }}>
                  <EditableField value={exp.description || ''} onChange={v => updateArr('experience', i, 'description', v)} editable={editable} multiline style={{ display: 'block' }} />
                </div>
              </div>
            ))}
            {editable && <AddButton label="Add Experience" onClick={() => onFieldChange?.('experience', [...data.experience, { company: 'Company', role: 'Role', from: 'Year', to: '', current: true }])} />}
          </div>
        </div>
      </div>
    </div>
  );
}
