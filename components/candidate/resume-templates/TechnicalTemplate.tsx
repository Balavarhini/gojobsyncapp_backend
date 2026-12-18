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
  return (
    <button onClick={onClick} className="hide-on-print" style={{ background: 'none', border: '1px dashed #555', color: '#555', fontSize: '9pt', padding: '2px 8px', borderRadius: 4, cursor: 'pointer', marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      + {label}
    </button>
  );
}

function DelButton({ onClick }: { onClick: () => void }) {
  return <button onClick={onClick} className="hide-on-print" style={{ background: '#fee2e2', border: 'none', color: '#dc2626', fontSize: '9pt', padding: '1px 5px', borderRadius: 4, cursor: 'pointer', marginLeft: 6, lineHeight: 1 }}>✕</button>;
}

export default function TechnicalTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const theme = data.themeColor || '#a3713f'; // default gold/brown
  
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    const updated = arr.map((e, i) => i === idx ? { ...e, [key]: val } : e);
    onFieldChange?.(field, updated);
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  return (
    <div style={{ fontFamily: '"Inter", "Helvetica Neue", sans-serif', color: '#222', lineHeight: 1.5, background: 'white', padding: '12mm', minHeight: '100%', boxSizing: 'border-box' }}>
      <div style={{ border: '1px solid #ddd', borderRadius: '12px', padding: '10mm', height: '100%' }}>
        {/* Header */}
        <div style={{ marginBottom: '4mm' }}>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '26pt', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', color: '#111' }}>
            <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="Your Name" />
          </h1>
          <h2 style={{ margin: '0 0 8px 0', fontSize: '13pt', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '2px', color: '#444' }}>
            <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="Professional Title" />
          </h2>
          <div style={{ fontSize: '9pt', color: '#555' }}>
            <EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="Location" />
            {data.location && ' | '}
            <EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="Email" />
            {' | '}
            <EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="Phone" />
          </div>
        </div>

        <div style={{ borderTop: `2px solid ${theme}`, margin: '4mm 0' }} />

        {/* Summary */}
        <div style={{ marginBottom: '6mm' }}>
          <h3 style={{ fontSize: '11pt', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2mm', color: '#111' }}>Summary</h3>
          <div style={{ fontSize: '9.5pt', textAlign: 'justify' }}>
            <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} placeholder="Summary..." />
          </div>
        </div>

        {/* Skills */}
        <div style={{ marginBottom: '6mm', display: 'flex', gap: '5mm' }}>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: '10pt', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2mm', color: '#111', borderBottom: '1px solid #ddd', paddingBottom: '2px' }}>Professional Skills</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', fontSize: '9pt', rowGap: '2px' }}>
              {data.skills?.map((s, i) => (
                <div key={i}>
                  <EditableField value={s} onChange={v => { const n = [...data.skills]; n[i] = v; onFieldChange?.('skills', n); }} editable={editable} />
                  {editable && <DelButton onClick={() => onFieldChange?.('skills', data.skills.filter((_, idx) => idx !== i))} />}
                </div>
              ))}
            </div>
            {editable && <AddButton label="Add Skill" onClick={() => onFieldChange?.('skills', [...data.skills, 'New Skill'])} />}
          </div>
        </div>

        {/* Experience */}
        <div style={{ marginBottom: '6mm' }}>
          <h3 style={{ fontSize: '11pt', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3mm', color: '#111', borderBottom: '1px solid #ddd', paddingBottom: '2px' }}>Professional Experience</h3>
          {data.experience?.map((exp, i) => (
            <div key={i} style={{ marginBottom: '4mm', position: 'relative' }}>
              {editable && <DelButton onClick={() => delArr('experience', i)} />}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <strong style={{ fontSize: '10pt' }}>
                  <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />
                  {', '}
                  <span style={{ fontWeight: 400 }}><EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} /></span>
                </strong>
                <span style={{ fontSize: '9.5pt', fontWeight: 600 }}>
                  <EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> - {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}
                </span>
              </div>
              <div style={{ fontSize: '9.5pt', marginTop: '2px' }}>
                <EditableField value={exp.description || ''} onChange={v => updateArr('experience', i, 'description', v)} editable={editable} multiline style={{ display: 'block' }} />
              </div>
            </div>
          ))}
          {editable && <AddButton label="Add Experience" onClick={() => onFieldChange?.('experience', [...data.experience, { company: 'Company', role: 'Role', from: 'Year', to: '', current: true }])} />}
        </div>

        {/* Education */}
        <div style={{ marginBottom: '6mm' }}>
          <h3 style={{ fontSize: '11pt', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3mm', color: '#111', borderBottom: '1px solid #ddd', paddingBottom: '2px' }}>Education</h3>
          {data.education?.map((edu, i) => (
            <div key={i} style={{ marginBottom: '3mm', position: 'relative' }}>
              {editable && <DelButton onClick={() => delArr('education', i)} />}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <strong style={{ fontSize: '10pt' }}><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></strong>
                <span style={{ fontSize: '9.5pt', fontWeight: 600 }}><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></span>
              </div>
              <div style={{ fontSize: '9.5pt' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
            </div>
          ))}
          {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
        </div>
      </div>
    </div>
  );
}
