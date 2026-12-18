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

export default function ProfileTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const theme = data.themeColor || '#000000';
  
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  return (
    <div style={{ fontFamily: '"Times New Roman", Times, serif', color: '#000', lineHeight: 1.5, background: 'white', padding: '12mm', minHeight: '100%', boxSizing: 'border-box' }}>
      <div style={{ border: '1px solid #ddd', borderRadius: '12px', padding: '10mm', height: '100%' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', gap: '8mm', alignItems: 'center', marginBottom: '8mm' }}>
          {/* Photo */}
          <div style={{ width: '35mm', height: '42mm', background: '#f1f5f9', borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
            {(data as any).photoUrl ? (
              <img src={(data as any).photoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '10pt', textAlign: 'center', padding: '4px' }}>
                Photo
              </div>
            )}
          </div>
          
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: '0 0 4px 0', fontSize: '28pt', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>
              <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="Your Name" />
            </h1>
            <h2 style={{ margin: '0 0 10px 0', fontSize: '14pt', fontWeight: 'normal', textTransform: 'uppercase', letterSpacing: '2px', color: '#333' }}>
              <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="Professional Title" />
            </h2>
            
            <div style={{ borderTop: '2px solid #000', margin: '10px 0', width: '100%' }} />
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5mm', fontSize: '10pt' }}>
              <div style={{ flex: '1 1 45%' }}><EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="Email" /></div>
              <div style={{ flex: '1 1 45%' }}><EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="Location" /></div>
              <div style={{ flex: '1 1 45%' }}><EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="Phone" /></div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div style={{ marginBottom: '8mm' }}>
          <h3 style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '2mm', borderBottom: '1px solid #000', paddingBottom: '2px' }}>Professional Summary</h3>
          <div style={{ fontSize: '10pt', textAlign: 'justify' }}>
            <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
          </div>
        </div>

        {/* Experience */}
        <div style={{ marginBottom: '8mm' }}>
          <h3 style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4mm', borderBottom: '1px solid #000', paddingBottom: '2px' }}>Professional Experience</h3>
          {data.experience?.map((exp, i) => (
            <div key={i} style={{ marginBottom: '5mm', position: 'relative' }}>
              {editable && <DelButton onClick={() => delArr('experience', i)} />}
              <div style={{ fontWeight: 'bold', fontSize: '10.5pt' }}>
                <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />
              </div>
              <div style={{ fontSize: '10pt', color: '#333' }}>
                <EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} />
              </div>
              <div style={{ fontSize: '9.5pt', color: '#555', marginBottom: '2mm' }}>
                <EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> – {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}
              </div>
              <div style={{ fontSize: '10pt', textAlign: 'justify' }}>
                <EditableField value={exp.description || ''} onChange={v => updateArr('experience', i, 'description', v)} editable={editable} multiline style={{ display: 'block' }} />
              </div>
            </div>
          ))}
          {editable && <AddButton label="Add Experience" onClick={() => onFieldChange?.('experience', [...data.experience, { company: 'Company', role: 'Role', from: 'Year', to: '', current: true }])} />}
        </div>

        {/* Education & Skills */}
        <div style={{ display: 'flex', gap: '8mm' }}>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4mm', borderBottom: '1px solid #000', paddingBottom: '2px' }}>Education</h3>
            {data.education?.map((edu, i) => (
              <div key={i} style={{ marginBottom: '3mm', position: 'relative' }}>
                {editable && <DelButton onClick={() => delArr('education', i)} />}
                <div style={{ fontWeight: 'bold', fontSize: '10pt' }}><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></div>
                <div style={{ fontSize: '9.5pt' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
                <div style={{ fontSize: '9pt', color: '#555' }}>Graduated: <EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></div>
              </div>
            ))}
            {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
          </div>
          
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4mm', borderBottom: '1px solid #000', paddingBottom: '2px' }}>Skills</h3>
            <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '10pt' }}>
              {data.skills?.map((s, i) => (
                <li key={i} style={{ marginBottom: '2px', position: 'relative' }}>
                  <EditableField value={s} onChange={v => { const n = [...data.skills]; n[i] = v; onFieldChange?.('skills', n); }} editable={editable} />
                  {editable && <DelButton onClick={() => onFieldChange?.('skills', data.skills.filter((_, idx) => idx !== i))} />}
                </li>
              ))}
            </ul>
            {editable && <AddButton label="Add Skill" onClick={() => onFieldChange?.('skills', [...data.skills, 'New Skill'])} />}
          </div>
        </div>

      </div>
    </div>
  );
}
