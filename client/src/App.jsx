import React, { useEffect, useRef, useState } from 'react';
import {
  Activity as Pulse,
  Layers,
  Search,
  Plus,
  RefreshCw,
  Columns3,
  List as Rows,
  ChevronDown,
  ArrowDownWideNarrow,
  CircleAlert,
  Folder,
  UserRound,
  X,
} from 'lucide-react';
import { priorities, projects, needsResolution } from '../../shared/options';
import { listIssues, createIssue, updateIssue, deleteIssue } from './api';
import { Board, List, Activity } from './Board';
import IssueDialog from './IssueDialog';

function Filter({ icon: Icon, label, options, current, change }) {
  return (
    <label className={'filter' + (current ? ' selected' : '')}>
      <Icon size={15} />
      <span>{current || label}</span>
      <ChevronDown size={13} />
      <select aria-label={label} value={current} onChange={(e) => change(e.target.value)}>
        {label !== 'Sort' && <option value="">All {label.toLowerCase()}</option>}
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

export default function App() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editor, setEditor] = useState(null);
  const [view, setView] = useState('Board');
  const [query, setQuery] = useState('');
  const [project, setProject] = useState('');
  const [priority, setPriority] = useState('');
  const [assignee, setAssignee] = useState('');
  const [sort, setSort] = useState('Last updated');
  const search = useRef(null);

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      setIssues(await listIssues());
    } catch {
      setError('Could not load the board. Check the server and refresh.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timeout);
  }, [message]);
  useEffect(() => {
    function shortcut(e) {
      if (!editor && e.key === '/' && e.target !== search.current && !e.ctrlKey) {
        e.preventDefault();
        search.current.focus();
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [editor]);

  function clear() {
    setQuery('');
    setProject('');
    setAssignee('');
    setPriority('');
  }
  function add(status = 'Open') {
    setEditor({ status });
  }
  function edit(issue) {
    setEditor({ issue, status: issue.status });
  }
  async function save(issue, data) {
    setBusy(true);
    try {
      const result = await (issue ? updateIssue(issue, data) : createIssue(data));
      setIssues((items) => [result, ...items.filter((item) => item._id !== result._id)]);
      if (!issue) {
        clear();
        if (view === 'Activity') setView('Board');
      }
      setError('');
      setMessage(issue ? 'Changes saved' : 'Issue created');
    } finally {
      setBusy(false);
    }
  }
  async function remove(issue) {
    setBusy(true);
    try {
      await deleteIssue(issue);
      setIssues((items) => items.filter((item) => item._id !== issue._id));
      setAssignee('');
      setMessage('Issue deleted');
    } finally {
      setBusy(false);
    }
  }
  async function move(issue, status) {
    if (busy || loading) return;
    if (needsResolution(status) && !issue.resolution) setEditor({ issue, status });
    else {
      try {
        await save(issue, { status });
      } catch (err) {
        setError(err.message);
      }
    }
  }

  const owner = (issue) => issue.assignee || 'Unassigned';
  const people = [...new Set(issues.map(owner))].sort();
  const visible = issues
    .filter(
      (issue) =>
        (!project || issue.project === project) &&
        (!priority || issue.priority === priority) &&
        (!assignee || owner(issue) === assignee) &&
        [issue.title, issue.key, issue.description, issue.assignee, issue.resolution]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'Priority'
        ? priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
        : Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    );
  const filtered = Boolean(query || project || priority || assignee);
  const open = visible.filter((item) => !needsResolution(item.status)).length;
  const activity = view === 'Activity';

  return (
    <>
      <header>
        <div className="wrap nav">
          <div className="brand">
            <img src="/mark.svg" alt="" />
            IssueFlow
          </div>
          <nav>
            <button aria-pressed={!activity} onClick={() => setView('Board')}>
              <Layers size={17} /> Issues
            </button>
            <button aria-pressed={activity} onClick={() => setView('Activity')}>
              <Pulse size={17} /> Activity
            </button>
          </nav>
          <div className="search">
            <Search size={16} />
            <input
              ref={search}
              placeholder="Search issues…"
              aria-label="Search issues"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query ? (
              <button aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={15} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
          <button
            aria-label="Refresh board"
            title="Refresh board"
            className="icon"
            disabled={busy || loading}
            onClick={refresh}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="line heading">
          <div>
            <h1>{activity ? 'Activity' : view === 'Board' ? 'Issue board' : 'Issue list'}</h1>
            <p>
              {loading
                ? 'Loading…'
                : activity
                  ? 'History of current issues'
                  : visible.length +
                    (visible.length === 1 ? ' issue' : ' issues') +
                    ' · ' +
                    open +
                    ' active · ' +
                    (visible.length - open) +
                    ' completed'}
            </p>
          </div>
          <button className="primary" disabled={loading || busy} onClick={() => add()}>
            <Plus size={18} /> New issue
          </button>
        </div>
        <div className="toolbar">
          <Filter
            label="Project"
            icon={Folder}
            current={project}
            options={projects}
            change={setProject}
          />
          <Filter
            label="Priority"
            icon={CircleAlert}
            current={priority}
            options={priorities}
            change={setPriority}
          />
          <Filter
            label="Assignee"
            icon={UserRound}
            current={assignee}
            options={people}
            change={setAssignee}
          />
          {filtered && (
            <button className="clear" onClick={clear}>
              Clear
            </button>
          )}
          {!activity && (
            <div className="right">
              <Filter
                label="Sort"
                icon={ArrowDownWideNarrow}
                current={sort}
                options={['Last updated', 'Priority']}
                change={(value) => setSort(value || 'Last updated')}
              />
              <div className="switch">
                <button
                  aria-label="Board view"
                  title="Board view"
                  aria-pressed={view === 'Board'}
                  onClick={() => setView('Board')}
                >
                  <Columns3 size={17} />
                </button>
                <button
                  aria-label="List view"
                  title="List view"
                  aria-pressed={view === 'List'}
                  onClick={() => setView('List')}
                >
                  <Rows size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
        {error && (
          <p role="alert">
            {error} <button onClick={refresh}>Refresh</button>
          </p>
        )}
        {!loading && !error && !visible.length ? (
          <div className="empty">
            <Layers size={28} />
            <h2>{filtered ? 'No matching issues' : 'Your board is empty'}</h2>
            <button className="basic" onClick={() => (filtered ? clear() : add())}>
              {filtered ? 'Clear filters' : 'Create first issue'}
            </button>
          </div>
        ) : (
          !loading &&
          (activity ? (
            <Activity issues={visible} edit={edit} />
          ) : view === 'List' ? (
            <List issues={visible} edit={edit} />
          ) : (
            <Board issues={visible} edit={edit} add={add} move={move} />
          ))
        )}
      </main>
      {editor && (
        <IssueDialog
          {...editor}
          project={project}
          onDismiss={() => setEditor(null)}
          save={save}
          remove={remove}
          busy={busy}
        />
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  );
}
