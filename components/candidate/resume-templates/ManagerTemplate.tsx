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

export default function ManagerTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  const Header = ({ title }: { title: string }) => (
    <div style={{ fontSize: '10.5pt', fontWeight: 800, color: '#111', textTransform: 'uppercase', marginBottom: '3mm', borderBottom: '2px solid #e5e5e5', paddingBottom: '2px' }}>
      {title}
    </div>
  );

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', color: '#333', lineHeight: 1.5, background: 'white', padding: '15mm', minHeight: '100%', boxSizing: 'border-box' }}>
      <div style={{ border: '1px solid #ddd', borderRadius: '12px', padding: '10mm', height: '100%' }}>
        
        {/* Top Section */}
        <div style={{ display: 'flex', gap: '6mm', alignItems: 'flex-start', marginBottom: '8mm' }}>
          <div style={{ width: '32mm', height: '32mm', background: '#f1f5f9', flexShrink: 0, overflow: 'hidden' }}>
            {(data as any).photoUrl ? (
              <img src={(data as any).photoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '9pt', border: '1px solid #ddd' }}>Photo</div>
            )}
          </div>

          <div style={{ flex: 1 }}>
            <h1 style={{ margin: '0 0 2px 0', fontSize: '32pt', fontWeight: 'normal', textTransform: 'uppercase', lineHeight: 1, color: '#111', letterSpacing: '2px' }}>
              <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="Your Name" />
            </h1>
            <h2 style={{ margin: '4px 0 0 0', fontSize: '13pt', fontWeight: 'normal', color: '#555' }}>
              <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="Professional Title" />
            </h2>
          </div>

          <div style={{ width: '35%', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '9pt', color: '#444' }}>
            <div style={{ borderBottom: '1px solid #ddd', paddingBottom: '2px' }}>
              <EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="Email" />
            </div>
            <div style={{ borderBottom: '1px solid #ddd', paddingBottom: '2px' }}>
              <EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="Phone" />
            </div>
            <div style={{ borderBottom: '1px solid #ddd', paddingBottom: '2px' }}>
              <EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="Location" />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div style={{ marginBottom: '8mm' }}>
          <Header title="Summary" />
          <div style={{ fontSize: '9.5pt', textAlign: 'justify', color: '#444' }}>
            <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
          </div>
        </div>

        {/* 2 Columns */}
        <div style={{ display: 'flex', gap: '8mm' }}>
          
          {/* Left Column */}
          <div style={{ width: '35%' }}>
            
            <div style={{ marginBottom: '6mm' }}>
              <Header title="Education" />
              {data.education?.map((edu, i) => (
                <div key={i} style={{ marginBottom: '4mm', position: 'relative' }}>
                  {editable && <DelButton onClick={() => delArr('education', i)} />}
                  <div style={{ fontWeight: 700, fontSize: '9.5pt', color: '#111' }}><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></div>
                  <div style={{ fontWeight: 700, fontSize: '9pt', color: '#444' }}><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></div>
                  <div style={{ fontSize: '9pt', color: '#666', marginTop: '2px' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
                </div>
              ))}
              {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
            </div>

            <div style={{ marginBottom: '6mm' }}>
              <Header title="Key Skills" />
              <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '9.5pt', color: '#444' }}>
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
              <div>
                <Header title="Language" />
                <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '9.5pt', color: '#444' }}>
                  {data.languages.map((l, i) => (
                    <li key={i} style={{ marginBottom: '2px' }}>
                      <EditableField value={l.language} onChange={v => updateArr('languages', i, 'language', v)} editable={editable} /> ({l.proficiency})
                    </li>
                  ))}
                </ul>
              </div>
            )}

          </div>

          {/* Right Column */}
          <div style={{ width: '65%' }}>
            <Header title="Professional Experience" />
            {data.experience?.map((exp, i) => (
              <div key={i} style={{ marginBottom: '5mm', position: 'relative' }}>
                {editable && <DelButton onClick={() => delArr('experience', i)} />}
                <div style={{ fontWeight: 700, fontSize: '10.5pt', color: '#111', marginBottom: '2px' }}>
                  <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />, <EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} />
                </div>
                <div style={{ fontSize: '9pt', color: '#666', marginBottom: '3mm' }}>
                  <EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> - {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}
                </div>
                <div style={{ fontSize: '9.5pt', color: '#444', textAlign: 'justify' }}>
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
