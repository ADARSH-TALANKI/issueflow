import React, { useState } from 'react';
import {
  CircleDashed,
  CircleCheck,
  CircleDot,
  CheckCheck,
  Plus,
  Clock3,
  Monitor,
  Smartphone,
  Braces,
  Component,
  UserRound,
  SignalHigh,
  SignalMedium,
  SignalLow,
  OctagonAlert,
} from 'lucide-react';
import { projects, priorities, statuses } from '../../shared/options';

function age(date) {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(date)) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return minutes + 'm ago';
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago';
  return Math.floor(minutes / 1440) + 'd ago';
}

function Assignee({ name }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  const tone = name ? 1 + (name.charCodeAt(0) % 5) : 0;
  return (
    <span className="person">
      <span className={'avatar tone' + tone}>{initials || <UserRound size={13} />}</span>
      <span>{name || 'Unassigned'}</span>
    </span>
  );
}

function Project({ value }) {
  const index = projects.indexOf(value);
  const Icon = [Monitor, Smartphone, Braces, Component][index];
  return (
    <span className={'tag project' + index}>
      <Icon size={13} />
      {value}
    </span>
  );
}

function Priority({ value }) {
  const index = priorities.indexOf(value);
  const Icon = [OctagonAlert, SignalHigh, SignalMedium, SignalLow][index];
  return (
    <span className={'priority level' + index}>
      <Icon size={16} />
      {value}
    </span>
  );
}

function Status({ value }) {
  const index = statuses.indexOf(value);
  const Icon = [CircleDashed, CircleDot, CircleCheck, CheckCheck][index];
  return (
    <span className={'status state' + index}>
      <Icon size={17} />
      {value}
    </span>
  );
}

function Card({ issue, edit }) {
  return (
    <button
      className="ticket"
      draggable
      onClick={() => edit(issue)}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', issue._id);
      }}
    >
      <span className="line">
        <span className="key">{issue.key}</span>
        <Priority value={issue.priority} />
      </span>
      <strong>{issue.title}</strong>
      <Project value={issue.project} />
      <span className="line cardFooter">
        <Assignee name={issue.assignee} />
        <span className="age" title={new Date(issue.updatedAt).toLocaleString()}>
          <Clock3 size={12} />
          {age(issue.updatedAt)}
        </span>
      </span>
    </button>
  );
}

export function Board({ issues, edit, add, move }) {
  const [over, setOver] = useState(null);
  return (
    <div className="board">
      {statuses.map((status) => {
        const group = issues.filter((issue) => issue.status === status);
        return (
          <section
            key={status}
            className={'lane' + (over === status ? ' over' : '')}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(status);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setOver(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setOver(null);
              const issue = issues.find(
                (item) => item._id === event.dataTransfer.getData('text/plain'),
              );
              if (issue && issue.status !== status) move(issue, status);
            }}
          >
            <div className="laneHeader">
              <Status value={status} />
              <span className="count">{group.length}</span>
              <button
                className="icon"
                aria-label={'New issue in ' + status}
                onClick={() => add(status)}
              >
                <Plus size={17} />
              </button>
            </div>
            {group.map((issue) => (
              <Card key={issue._id} issue={issue} edit={edit} />
            ))}
            {!group.length && (
              <button className="emptyLane" onClick={() => add(status)}>
                <Plus size={15} /> Add issue
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function List({ issues, edit }) {
  return (
    <div className="list">
      {issues.map((issue) => (
        <button className="listRow" key={issue._id} onClick={() => edit(issue)}>
          <span className="key">{issue.key}</span>
          <strong>{issue.title}</strong>
          <Project value={issue.project} />
          <Status value={issue.status} />
          <Priority value={issue.priority} />
          <Assignee name={issue.assignee} />
        </button>
      ))}
    </div>
  );
}

export function Activity({ issues, edit }) {
  const events = issues
    .flatMap((issue) => issue.history.map((event) => ({ issue, event })))
    .sort((a, b) => Date.parse(b.event.at) - Date.parse(a.event.at));
  return (
    <div className="list">
      {events.map(({ event, issue }, i) => (
        <button key={i} className="activityRow" onClick={() => edit(issue)}>
          <span className="key">{issue.key}</span>
          <span>
            <strong>{issue.title}</strong>
            <span>{event.summary}</span>
            {event.note && <small>{event.note}</small>}
          </span>
          <time>{new Date(event.at).toLocaleString()}</time>
        </button>
      ))}
    </div>
  );
}
