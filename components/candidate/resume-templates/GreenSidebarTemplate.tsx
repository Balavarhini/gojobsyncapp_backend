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

export default function GreenSidebarTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const theme = data.themeColor || '#1e3f42'; // Dark green
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  const HeaderLeft = ({ title, icon }: { title: string, icon: string }) => (
    <div style={{ fontSize: '11pt', fontWeight: 600, color: 'white', marginBottom: '4mm', display: 'flex', alignItems: 'center', gap: '8px' }}>
      <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12pt' }}>{icon}</div>
      {title}
    </div>
  );

  const HeaderRight = ({ title }: { title: string }) => (
    <div style={{ fontSize: '12pt', fontWeight: 700, color: '#111', textTransform: 'uppercase', marginBottom: '4mm', paddingBottom: '2px' }}>
      {title}
    </div>
  );

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', color: '#333', lineHeight: 1.5, background: 'white', minHeight: '100%', boxSizing: 'border-box', display: 'flex' }}>
      
      {/* Left Sidebar */}
      <div style={{ width: '35%', background: theme, color: 'white', padding: '15mm 8mm', borderTopRightRadius: '30px', borderBottomRightRadius: '30px' }}>
        
        <div style={{ marginBottom: '12mm' }}>
          <HeaderLeft title="CONTACT" icon="👤" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '9pt', color: 'rgba(255,255,255,0.9)', paddingLeft: '36px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              • <EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="Phone" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              • <EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="Email" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              • <EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="Location" />
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '12mm' }}>
          <HeaderLeft title="CORE SKILLS" icon="🎯" />
          <ul style={{ margin: 0, paddingLeft: '36px', fontSize: '9pt', color: 'rgba(255,255,255,0.9)' }}>
            {data.skills?.map((s, i) => (
              <li key={i} style={{ marginBottom: '2px', position: 'relative' }}>
                <EditableField value={s} onChange={v => { const n = [...data.skills]; n[i] = v; onFieldChange?.('skills', n); }} editable={editable} />
                {editable && <DelButton onClick={() => onFieldChange?.('skills', data.skills.filter((_, idx) => idx !== i))} />}
              </li>
            ))}
          </ul>
          {editable && <div style={{ paddingLeft: '36px' }}><AddButton label="Add Skill" onClick={() => onFieldChange?.('skills', [...data.skills, 'New Skill'])} /></div>}
        </div>

        <div style={{ marginBottom: '12mm' }}>
          <HeaderLeft title="EDUCATION" icon="🎓" />
          <div style={{ paddingLeft: '36px' }}>
            {data.education?.map((edu, i) => (
              <div key={i} style={{ marginBottom: '4mm', position: 'relative' }}>
                {editable && <DelButton onClick={() => delArr('education', i)} />}
                <div style={{ fontWeight: 600, fontSize: '9.5pt', color: 'white' }}>• <EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></div>
                <div style={{ fontSize: '9pt', color: 'rgba(255,255,255,0.8)', paddingLeft: '10px' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
                <div style={{ fontSize: '9pt', color: 'rgba(255,255,255,0.6)', paddingLeft: '10px' }}><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></div>
              </div>
            ))}
            {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
          </div>
        </div>

        {data.languages && data.languages.length > 0 && (
          <div>
            <HeaderLeft title="LANGUAGES" icon="🗣️" />
            <ul style={{ margin: 0, paddingLeft: '36px', fontSize: '9pt', color: 'rgba(255,255,255,0.9)' }}>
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
      <div style={{ width: '65%', padding: '15mm 12mm' }}>
        
        {/* Name block */}
        <div style={{ marginBottom: '10mm' }}>
          <h1 style={{ margin: '0 0 4px 0', fontSize: '36pt', fontWeight: 500, color: '#111', textTransform: 'uppercase', letterSpacing: '4px' }}>
            <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="YOUR NAME" />
          </h1>
          <h2 style={{ margin: 0, fontSize: '14pt', fontWeight: 400, color: '#555', letterSpacing: '8px', textTransform: 'uppercase' }}>
            <EditableField value={data.headline} onChange={v => onFieldChange?.('headline', v)} editable={editable} placeholder="PROFESSIONAL TITLE" />
          </h2>
        </div>

        <div style={{ marginBottom: '10mm' }}>
          <HeaderRight title="Professional Summary" />
          <div style={{ fontSize: '10pt', textAlign: 'justify', color: '#444' }}>
            <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
          </div>
        </div>

        <div>
          <HeaderRight title="Professional Experience" />
          {data.experience?.map((exp, i) => (
            <div key={i} style={{ marginBottom: '6mm', position: 'relative' }}>
              {editable && <DelButton onClick={() => delArr('experience', i)} />}
              <div style={{ fontWeight: 700, fontSize: '11pt', color: '#111' }}>
                <EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />
              </div>
              <div style={{ fontWeight: 700, fontSize: '9.5pt', color: '#333' }}>
                <EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> - {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}
              </div>
              <div style={{ fontSize: '10pt', color: '#111', fontStyle: 'italic', marginBottom: '2mm' }}>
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
  );
}
