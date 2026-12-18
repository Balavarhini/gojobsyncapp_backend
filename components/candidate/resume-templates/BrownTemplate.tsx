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

export default function BrownTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const theme = data.themeColor || '#4a3b32'; // Brownish color
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  const HeaderLeft = ({ title }: { title: string }) => (
    <div style={{ fontSize: '11pt', fontWeight: 800, color: 'white', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4mm' }}>
      {title}
    </div>
  );

  const HeaderRight = ({ title }: { title: string }) => (
    <div style={{ fontSize: '12pt', fontWeight: 800, color: '#111', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4mm' }}>
      {title}
    </div>
  );

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', color: '#333', lineHeight: 1.5, background: 'white', minHeight: '100%', boxSizing: 'border-box', display: 'flex' }}>
      
      {/* Left Sidebar */}
      <div style={{ width: '35%', background: theme, color: 'white', padding: '40mm 8mm 10mm 8mm', position: 'relative' }}>
        
        {/* Photo Container */}
        <div style={{ position: 'absolute', top: '8mm', left: '8mm', width: '38mm', height: '38mm', borderRadius: '50%', background: '#fff', border: '4px solid white', overflow: 'hidden', zIndex: 10 }}>
          {(data as any).photoUrl ? (
            <img src={(data as any).photoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '9pt' }}>Photo</div>
          )}
        </div>

        <div style={{ marginBottom: '8mm', marginTop: '10mm' }}>
          <HeaderLeft title="About Me" />
          <div style={{ fontSize: '9.5pt', textAlign: 'justify', color: 'rgba(255,255,255,0.9)' }}>
            <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
          </div>
        </div>

        <div style={{ marginBottom: '8mm' }}>
          <HeaderLeft title="Education" />
          {data.education?.map((edu, i) => (
            <div key={i} style={{ marginBottom: '4mm', position: 'relative' }}>
              {editable && <DelButton onClick={() => delArr('education', i)} />}
              <div style={{ fontWeight: 700, fontSize: '9.5pt', color: 'white' }}><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></div>
              <div style={{ fontSize: '9pt', color: 'rgba(255,255,255,0.9)' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
              <div style={{ fontSize: '9pt', color: 'rgba(255,255,255,0.7)' }}><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></div>
            </div>
          ))}
          {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
        </div>

        <div style={{ marginBottom: '8mm' }}>
          <HeaderLeft title="Skills" />
          <div style={{ fontSize: '9.5pt', color: 'rgba(255,255,255,0.9)' }}>
            {data.skills?.map((s, i) => (
              <div key={i} style={{ marginBottom: '4px', position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <EditableField value={s} onChange={v => { const n = [...data.skills]; n[i] = v; onFieldChange?.('skills', n); }} editable={editable} />
                <div style={{ width: '40px', height: '4px', background: 'rgba(255,255,255,0.4)', borderRadius: '2px' }}></div>
                {editable && <DelButton onClick={() => onFieldChange?.('skills', data.skills.filter((_, idx) => idx !== i))} />}
              </div>
            ))}
          </div>
          {editable && <AddButton label="Add Skill" onClick={() => onFieldChange?.('skills', [...data.skills, 'New Skill'])} />}
        </div>

        {data.languages && data.languages.length > 0 && (
          <div>
            <HeaderLeft title="Language" />
            <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '9.5pt', color: 'rgba(255,255,255,0.9)' }}>
              {data.languages.map((l, i) => (
                <li key={i} style={{ marginBottom: '2px' }}>
                  <EditableField value={l.language} onChange={v => updateArr('languages', i, 'language', v)} editable={editable} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Right Column */}
      <div style={{ width: '65%' }}>
        
        {/* Name Header Block */}
        <div style={{ background: '#a08573', padding: '10mm 10mm 10mm 20mm', color: 'white' }}>
          <h1 style={{ margin: '0 0 2px 0', fontSize: '28pt', fontWeight: 600, letterSpacing: '2px', textTransform: 'uppercase' }}>
            <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="YOUR NAME" />
          </h1>
          <h2 style={{ margin: 0, fontSize: '13pt', fontWeight: 400, letterSpacing: '2px' }}>
            <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="Professional Title" />
          </h2>
        </div>

        <div style={{ padding: '8mm 10mm' }}>
          {/* Contact Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4mm', marginBottom: '8mm', fontSize: '9pt', color: '#444' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11pt' }}>📞</span> <EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="Phone" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11pt' }}>✉️</span> <EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="Email" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', gridColumn: '1 / -1' }}>
              <span style={{ fontSize: '11pt' }}>📍</span> <EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="Location" />
            </div>
          </div>

          <div>
            <HeaderRight title="Experience" />
            <div style={{ position: 'relative', paddingLeft: '6mm', borderLeft: '1px solid #ccc', marginLeft: '2mm' }}>
              {data.experience?.map((exp, i) => (
                <div key={i} style={{ marginBottom: '6mm', position: 'relative' }}>
                  {editable && <div style={{ position: 'absolute', right: 0, top: 0 }}><DelButton onClick={() => delArr('experience', i)} /></div>}
                  <div style={{ position: 'absolute', left: '-7.5mm', top: '2px', width: '8px', height: '8px', borderRadius: '50%', background: 'white', border: '2px solid #a08573' }}></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '2px' }}>
                    <div style={{ fontWeight: 700, fontSize: '10.5pt', color: '#111' }}>
                      <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />
                    </div>
                    <div style={{ fontSize: '9pt', color: '#666' }}>
                      <EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> - {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}
                    </div>
                  </div>
                  <div style={{ fontSize: '9.5pt', color: '#555', fontStyle: 'italic', marginBottom: '2mm' }}>
                    <EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} />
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
