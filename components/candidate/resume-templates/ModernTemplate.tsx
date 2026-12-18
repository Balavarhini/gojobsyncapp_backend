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

export default function ModernTemplate({ data, onFieldChange, editable }: { data: ResumeData; onFieldChange?: (field: string, value: any) => void; editable?: boolean }) {
  const updateArr = (field: keyof ResumeData, idx: number, key: string, val: string) => {
    const arr = data[field] as any[];
    onFieldChange?.(field, arr.map((e, i) => i === idx ? { ...e, [key]: val } : e));
  };
  const delArr = (field: keyof ResumeData, idx: number) => onFieldChange?.(field, (data[field] as any[]).filter((_, i) => i !== idx));

  const Header = ({ title }: { title: string }) => (
    <div style={{ background: '#222', color: 'white', padding: '4px 12px', display: 'inline-block', borderRadius: '4px', fontSize: '10pt', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4mm' }}>
      {title}
    </div>
  );

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', color: '#333', lineHeight: 1.5, background: 'white', padding: '15mm', minHeight: '100%', boxSizing: 'border-box' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8mm' }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ margin: '0 0 4mm 0', fontSize: '26pt', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px', color: '#111' }}>
            <EditableField value={data.name} onChange={v => onFieldChange?.('name', v)} editable={editable} placeholder="Your Name" />
          </h1>
          <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '4px', fontSize: '10pt', color: '#222', fontWeight: 600 }}>
            <span>Address:</span> <span style={{ fontWeight: 400 }}><EditableField value={data.location || ''} onChange={v => onFieldChange?.('location', v)} editable={editable} placeholder="123 Anywhere St., Any City" /></span>
            <span>Phone:</span> <span style={{ fontWeight: 400 }}><EditableField value={data.phone} onChange={v => onFieldChange?.('phone', v)} editable={editable} placeholder="123-456-7890" /></span>
            <span>Email:</span> <span style={{ fontWeight: 400 }}><EditableField value={data.email} onChange={v => onFieldChange?.('email', v)} editable={editable} placeholder="hello@reallygreatsite.com" /></span>
          </div>
        </div>
        <div style={{ width: '32mm', height: '38mm', background: '#f1f5f9', overflow: 'hidden', flexShrink: 0, border: '1px solid #ddd' }}>
          {(data as any).photoUrl ? (
            <img src={(data as any).photoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '9pt' }}>Photo</div>
          )}
        </div>
      </div>

      {/* Summary */}
      <div style={{ marginBottom: '6mm' }}>
        <Header title="About Me" />
        <div style={{ fontSize: '10pt', textAlign: 'justify', color: '#444' }}>
          <EditableField value={data.summary} onChange={v => onFieldChange?.('summary', v)} editable={editable} multiline style={{ display: 'block' }} />
        </div>
      </div>

      {/* Experience */}
      <div style={{ marginBottom: '6mm' }}>
        <Header title="Work Experience" />
        {data.experience?.map((exp, i) => (
          <div key={i} style={{ marginBottom: '4mm', position: 'relative' }}>
            {editable && <DelButton onClick={() => delArr('experience', i)} />}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '10pt', color: '#111', marginBottom: '2px' }}>
              <span><EditableField value={exp.role} onChange={v => updateArr('experience', i, 'role', v)} editable={editable} />, <EditableField value={exp.company} onChange={v => updateArr('experience', i, 'company', v)} editable={editable} /></span>
              <span style={{ color: '#555', fontWeight: 400 }}><EditableField value={exp.from} onChange={v => updateArr('experience', i, 'from', v)} editable={editable} /> - {exp.current ? 'Present' : <EditableField value={exp.to} onChange={v => updateArr('experience', i, 'to', v)} editable={editable} />}</span>
            </div>
            <div style={{ fontSize: '10pt', color: '#444', paddingLeft: '4mm' }}>
              <EditableField value={exp.description || ''} onChange={v => updateArr('experience', i, 'description', v)} editable={editable} multiline style={{ display: 'block' }} />
            </div>
          </div>
        ))}
        {editable && <AddButton label="Add Experience" onClick={() => onFieldChange?.('experience', [...data.experience, { company: 'Company', role: 'Role', from: 'Year', to: '', current: true }])} />}
      </div>

      {/* Education */}
      <div style={{ marginBottom: '6mm' }}>
        <Header title="Education" />
        {data.education?.map((edu, i) => (
          <div key={i} style={{ marginBottom: '3mm', position: 'relative' }}>
            {editable && <DelButton onClick={() => delArr('education', i)} />}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '10pt', color: '#111', marginBottom: '2px' }}>
              <span><EditableField value={edu.degree} onChange={v => updateArr('education', i, 'degree', v)} editable={editable} /></span>
              <span style={{ color: '#555', fontWeight: 400 }}><EditableField value={edu.year} onChange={v => updateArr('education', i, 'year', v)} editable={editable} /></span>
            </div>
            <div style={{ fontSize: '10pt', color: '#444' }}><EditableField value={edu.college} onChange={v => updateArr('education', i, 'college', v)} editable={editable} /></div>
          </div>
        ))}
        {editable && <AddButton label="Add Education" onClick={() => onFieldChange?.('education', [...data.education, { degree: 'Degree', college: 'College', year: 'Year', cgpa: '' }])} />}
      </div>

      {/* Additional Info */}
      <div>
        <Header title="Additional Information" />
        <ul style={{ margin: 0, paddingLeft: '6mm', fontSize: '10pt', color: '#444' }}>
          <li style={{ marginBottom: '2px', position: 'relative' }}>
            <span style={{ fontWeight: 700, color: '#111' }}>Skills:</span>{' '}
            <EditableField value={data.skills?.join(', ') || ''} onChange={v => onFieldChange?.('skills', v.split(',').map(s => s.trim()))} editable={editable} />
          </li>
          {data.languages && data.languages.length > 0 && (
            <li style={{ marginBottom: '2px', position: 'relative' }}>
              <span style={{ fontWeight: 700, color: '#111' }}>Languages:</span>{' '}
              <EditableField value={data.languages?.map(l => l.language).join(', ') || ''} onChange={v => onFieldChange?.('languages', v.split(',').map(s => ({ language: s.trim(), proficiency: 'Fluent' })))} editable={editable} />
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
