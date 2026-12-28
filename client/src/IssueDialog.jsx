import React, { useEffect, useRef, useState } from 'react';
import { Trash2, X, History } from 'lucide-react';
import { priorities, statuses, projects, needsResolution } from '../../shared/options';

function SelectField({ name, values, value, onChange }) {
  return (
    <label>
      {name}
      <select aria-label={name} value={value} onChange={(event) => onChange(event.target.value)}>
        {values.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

export default function IssueDialog({ issue, status, project, onDismiss, save, remove, busy }) {
  const ref = useRef(null);
  const [data, setData] = useState({
    title: issue?.title || '',
    description: issue?.description || '',
    assignee: issue?.assignee || '',
    project: issue?.project || project || projects[0],
    status,
    priority: issue?.priority || 'Medium',
    resolution: issue?.resolution || '',
  });
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  function set(field, value) {
    setData((old) => ({ ...old, [field]: value }));
    setError('');
  }
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!confirm && data.title.trim().length < 3)
      return setError('Use at least three characters for the title.');
    if (!confirm && needsResolution(data.status) && !data.resolution.trim()) {
      return setError('A resolution note is required.');
    }
    try {
      if (confirm) await remove(issue);
      else await save(issue, data);
      onDismiss();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="editor-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onDismiss();
      }}
    >
      <form onSubmit={submit}>
        <div className="line">
          <h2 id="editor-title">
            {confirm ? 'Delete issue?' : issue ? 'Edit ' + issue.key : 'New issue'}
          </h2>
          <button
            className="icon"
            aria-label="Close"
            type="button"
            disabled={busy}
            onClick={onDismiss}
          >
            <X size={20} />
          </button>
        </div>
        {confirm ? (
          <p>“{issue.title}” and all its history will be permanently deleted.</p>
        ) : (
          <>
            <label>
              Title
              <input
                autoFocus
                required
                maxLength={120}
                placeholder="What needs fixing?"
                value={data.title}
                onChange={(e) => set('title', e.target.value)}
              />
            </label>
            <label>
              Description
              <textarea
                rows="3"
                maxLength={3000}
                placeholder="Include reproduction steps and expected behavior"
                value={data.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </label>
            <div className="fieldGrid">
              <SelectField
                name="Project"
                values={projects}
                value={data.project}
                onChange={(v) => set('project', v)}
              />
              <SelectField
                name="Priority"
                values={priorities}
                value={data.priority}
                onChange={(v) => set('priority', v)}
              />
              <SelectField
                name="Status"
                values={statuses}
                value={data.status}
                onChange={(v) => set('status', v)}
              />
              <label>
                Assignee
                <input
                  placeholder="Unassigned"
                  maxLength={60}
                  value={data.assignee}
                  onChange={(e) => set('assignee', e.target.value)}
                />
              </label>
            </div>
            {needsResolution(data.status) && (
              <label>
                Resolution note
                <textarea
                  required
                  maxLength={1000}
                  rows="2"
                  placeholder="How was the issue resolved?"
                  value={data.resolution}
                  onChange={(e) => set('resolution', e.target.value)}
                />
              </label>
            )}
            {issue && (
              <details>
                <summary>
                  <History size={15} /> Issue history ({issue.history.length})
                </summary>
                {[...issue.history].reverse().map((entry, i) => (
                  <div className="event" key={i}>
                    <strong>{entry.summary}</strong>
                    <time>{new Date(entry.at).toLocaleString()}</time>
                    {entry.note && <div>{entry.note}</div>}
                  </div>
                ))}
              </details>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          {issue && !confirm && (
            <button
              className="remove"
              type="button"
              disabled={busy}
              onClick={() => setConfirm(true)}
            >
              <Trash2 size={15} /> Delete
            </button>
          )}
          <button
            type="button"
            className="basic"
            disabled={busy}
            onClick={() => {
              if (confirm) {
                setConfirm(false);
                setError('');
              } else onDismiss();
            }}
          >
            Cancel
          </button>
          <button className={confirm ? 'danger' : 'primary'} disabled={busy}>
            {busy ? 'Saving…' : confirm ? 'Delete issue' : issue ? 'Save changes' : 'Create issue'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
