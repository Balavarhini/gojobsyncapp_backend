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

export default function BoldTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  const Header = ({ title }: { title: string }) => (
    <div style={{ fontSize: '11pt', fontWeight: 800, color: '#111', textTransform: 'uppercase', marginBottom: '3mm', borderBottom: '1px solid #ddd', paddingBottom: '2px', letterSpacing: '1px' }}>
      {title}
    </div>
  );

  return (
    <div style={{ fontFamily: '"Impact", "Arial Black", sans-serif', color: '#333', lineHeight: 1.5, background: '#f8f9fa', padding: '15mm', minHeight: '100%', boxSizing: 'border-box' }}>
      <div style={{ border: '1px solid #eee', background: 'white', borderRadius: '12px', padding: '10mm', height: '100%' }}>
        
        {/* HUGE Name */}
        <div style={{ textAlign: 'center', marginBottom: '8mm' }}>
          <h1 style={{ margin: 0, fontSize: '48pt', fontWeight: 900, textTransform: 'uppercase', lineHeight: 1, color: '#111', letterSpacing: '-1px' }}>
            <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="YOUR NAME" />
          </h1>
        </div>

        {/* 2 Columns */}
        <div style={{ display: 'flex', gap: '8mm', fontFamily: '"Arial", sans-serif' }}>
          
          {/* Left Column */}
          <div style={{ width: '35%', display: 'flex', flexDirection: 'column', gap: '6mm' }}>
            <div style={{ width: '100%', aspectRatio: '3/4', background: '#f1f5f9', overflow: 'hidden' }}>
              {(data as any).photoUrl ? (
                <img src={(data as any).photoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '9pt', border: '1px solid #ddd' }}>Photo</div>
              )}
            </div>

            <div style={{ background: '#111', color: 'white', padding: '4px 8px', textAlign: 'center', fontWeight: 700, fontSize: '10pt', textTransform: 'uppercase' }}>
              <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="Professional Title" />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '9pt', color: '#444' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11pt' }}>📍</span> <EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="Location" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11pt' }}>📞</span> <EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="Phone" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11pt' }}>✉️</span> <EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="Email" />
              </div>
            </div>

            <div>
              <Header title="Skills" />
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

            <div>
              <Header title="Education" />
              {data.education?.map((edu, i) => (
                <div key={i} style={{ marginBottom: '4mm', position: 'relative' }}>
                  {editable && <DelButton onClick={() => delArr('education', i)} />}
                  <div style={{ fontWeight: 600, fontSize: '9.5pt', color: '#111', fontStyle: 'italic' }}><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></div>
                  <div style={{ fontSize: '9pt', color: '#555' }}><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></div>
                  <div style={{ fontSize: '9pt', color: '#444', fontStyle: 'italic', marginTop: '2px' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
                </div>
              ))}
              {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
            </div>
          </div>

          {/* Right Column */}
          <div style={{ width: '65%' }}>
            
            <div style={{ marginBottom: '8mm' }}>
              <Header title="Profile" />
              <div style={{ fontSize: '10pt', textAlign: 'justify', color: '#444', lineHeight: 1.6 }}>
                <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
              </div>
            </div>

            <div>
              <Header title="Experience" />
              {data.experience?.map((exp, i) => (
                <div key={i} style={{ marginBottom: '5mm', position: 'relative' }}>
                  {editable && <DelButton onClick={() => delArr('experience', i)} />}
                  <div style={{ fontWeight: 700, fontSize: '10.5pt', color: '#111' }}>
                    <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />
                  </div>
                  <div style={{ fontSize: '9.5pt', color: '#555' }}>
                    <EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} />
                  </div>
                  <div style={{ fontSize: '9pt', color: '#666', marginBottom: '2mm', fontStyle: 'italic' }}>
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
    </div>
  );
}
