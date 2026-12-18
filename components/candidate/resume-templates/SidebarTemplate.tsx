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
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.1)'; (e.currentTarget as HTMLElement).style.outline = '1px dashed #fff'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ''; (e.currentTarget as HTMLElement).style.outline = 'none'; }}
      onFocus={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.2)'; (e.currentTarget as HTMLElement).style.outline = '2px solid #fff'; }}
    >{value}</span>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button onClick={onClick} className="hide-on-print" style={{ background: 'rgba(255,255,255,0.2)', border: '1px dashed #ccc', color: '#333', fontSize: '9pt', padding: '2px 8px', borderRadius: 4, cursor: 'pointer', marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>+ {label}</button>;
}

function DelButton({ onClick }: { onClick: () => void }) {
  return <button onClick={onClick} className="hide-on-print" style={{ background: '#fee2e2', border: 'none', color: '#dc2626', fontSize: '9pt', padding: '1px 5px', borderRadius: 4, cursor: 'pointer', marginLeft: 6, lineHeight: 1 }}>✕</button>;
}

export default function SidebarTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const theme = data.themeColor || '#2c3e50';
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  const HeaderLeft = ({ title }: { title: string }) => (
    <div style={{ fontSize: '14pt', fontWeight: 600, color: 'white', marginBottom: '4mm', paddingBottom: '2px' }}>
      {title}
    </div>
  );

  const HeaderRight = ({ title }: { title: string }) => (
    <div style={{ fontSize: '16pt', fontWeight: 600, color: '#333', marginBottom: '4mm', paddingBottom: '2px' }}>
      {title}
    </div>
  );

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', color: '#333', lineHeight: 1.5, background: 'white', minHeight: '100%', boxSizing: 'border-box', display: 'flex' }}>
      
      {/* Left Sidebar */}
      <div style={{ width: '35%', background: theme, color: 'white', padding: '10mm 8mm' }}>
        <div style={{ width: '35mm', height: '35mm', borderRadius: '50%', background: '#f1f5f9', overflow: 'hidden', margin: '0 auto 8mm auto', border: '3px solid rgba(255,255,255,0.2)' }}>
          {(data as any).photoUrl ? (
            <img src={(data as any).photoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '9pt', background: 'white' }}>Photo</div>
          )}
        </div>

        <div style={{ marginBottom: '8mm' }}>
          <HeaderLeft title="Contact" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '9pt', color: 'rgba(255,255,255,0.9)' }}>
            <EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="123 Anywhere St., Any City" />
            <EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="123-456-7890" />
            <EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="hello@reallygreatsite.com" />
          </div>
        </div>

        <div style={{ marginBottom: '8mm' }}>
          <HeaderLeft title="Education" />
          {data.education?.map((edu, i) => (
            <div key={i} style={{ marginBottom: '4mm', position: 'relative' }}>
              {editable && <DelButton onClick={() => delArr('education', i)} />}
              <div style={{ fontWeight: 700, fontSize: '9.5pt', color: 'white' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
              <div style={{ fontSize: '9pt', color: 'rgba(255,255,255,0.9)' }}><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></div>
              <div style={{ fontSize: '9pt', color: 'rgba(255,255,255,0.7)' }}><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></div>
            </div>
          ))}
          {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
        </div>

        <div style={{ marginBottom: '8mm' }}>
          <HeaderLeft title="Skills" />
          <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '9pt', color: 'rgba(255,255,255,0.9)' }}>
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
            <HeaderLeft title="Languages" />
            <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '9pt', color: 'rgba(255,255,255,0.9)' }}>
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
      <div style={{ width: '65%', padding: '10mm 12mm' }}>
        
        <div style={{ marginBottom: '8mm' }}>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '32pt', fontWeight: 800, color: theme, lineHeight: 1 }}>
            <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="Your Name" />
          </h1>
          <h2 style={{ margin: 0, fontSize: '14pt', fontWeight: 500, color: '#555' }}>
            <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="Professional Title" />
          </h2>
        </div>

        <div style={{ marginBottom: '8mm', fontSize: '10pt', textAlign: 'justify', color: '#444' }}>
          <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
        </div>

        <div>
          <HeaderRight title="Work Experience" />
          {data.experience?.map((exp, i) => (
            <div key={i} style={{ marginBottom: '6mm', position: 'relative' }}>
              {editable && <DelButton onClick={() => delArr('experience', i)} />}
              <div style={{ fontWeight: 700, fontSize: '11pt', color: '#111' }}>
                <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />, <EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} />
              </div>
              <div style={{ fontSize: '9.5pt', color: '#555', marginBottom: '2mm' }}>
                <EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> - {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}
              </div>
              <div style={{ fontSize: '10pt', color: '#444', textAlign: 'justify' }}>
                <EditableField value={exp.description || ''} onChange={v => updateArr('experience', i, 'description', v)} editable={editable} multiline style={{ display: 'block' }} />
              </div>
            </div>
          ))}
          {editable && <AddButton label="Add Experience" onClick={() => onFieldChange?.('experience', [...data.experience, { company: 'Company', role: 'Role', from: 'Year', to: '', current: true }])} />}
        </div>
        
      </div>

    </div>
  );
}
