import { Plus, Trash2 } from 'lucide-react';

const FLAG_OPTIONS = ['Normal', 'High', 'Low', 'Critical'];

export function LabParameterRows({ rows, onChange }) {
  const handleAdd = () => {
    onChange([
      ...rows,
      { parameter: '', value: '', unit: '', referenceRange: '', flag: 'Normal' },
    ]);
  };

  const handleRemove = (index) => {
    onChange(rows.filter((_, idx) => idx !== index));
  };

  const handleUpdate = (index, field, value) => {
    onChange(rows.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)));
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>
            Structured Test Parameters (Optional)
          </h3>
          <p className="caption" style={{ marginTop: 2 }}>
            Add discrete lab analytes, units, reference ranges, and abnormality flags.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleAdd}>
          <Plus size={14} /> Add Parameter
        </button>
      </div>

      {rows.length === 0 ? (
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-default)',
            background: 'var(--bg-surface-muted)',
            fontSize: '0.8125rem',
            color: 'var(--text-muted)',
            textAlign: 'center',
          }}
        >
          No structured parameters added yet. Click &ldquo;Add Parameter&rdquo; to record individual lab values.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rows.map((row, idx) => (
            <div
              key={idx}
              className="lab-param-row"
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 0.9fr) minmax(0, 0.8fr) minmax(0, 1.2fr) minmax(0, 0.9fr) auto',
                gap: 8,
                alignItems: 'center',
                padding: 10,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-surface-muted)',
              }}
            >
              <input
                className="input"
                type="text"
                aria-label={`Parameter name ${idx + 1}`}
                placeholder="Parameter (e.g. Hemoglobin)"
                value={row.parameter}
                onChange={(e) => handleUpdate(idx, 'parameter', e.target.value)}
              />
              <input
                className="input"
                type="text"
                aria-label={`Observed value ${idx + 1}`}
                placeholder="Value (14.2)"
                value={row.value}
                onChange={(e) => handleUpdate(idx, 'value', e.target.value)}
              />
              <input
                className="input"
                type="text"
                aria-label={`Unit ${idx + 1}`}
                placeholder="Unit (g/dL)"
                value={row.unit}
                onChange={(e) => handleUpdate(idx, 'unit', e.target.value)}
              />
              <input
                className="input"
                type="text"
                aria-label={`Reference range ${idx + 1}`}
                placeholder="Ref (13.0 - 17.0)"
                value={row.referenceRange}
                onChange={(e) => handleUpdate(idx, 'referenceRange', e.target.value)}
              />
              <select
                className="select"
                aria-label={`Flag ${idx + 1}`}
                value={row.flag || 'Normal'}
                onChange={(e) => handleUpdate(idx, 'flag', e.target.value)}
              >
                {FLAG_OPTIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove parameter ${idx + 1}`}
                style={{ color: 'var(--color-danger)' }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
