import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import * as repository from '../repositories/issues.js';
import { statuses, priorities, projects, needsResolution } from '../../shared/options.js';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const fields = z.strictObject({
  title: z.string().trim().min(3).max(120),
  project: z.enum(projects),
  priority: z.enum(priorities),
  status: z.enum(statuses),
  description: z.string().trim().max(3000),
  assignee: z.string().trim().max(60),
  resolution: z.string().trim().max(1000),
});
const version = z.number().int().nonnegative();
const patchSchema = fields.partial().extend({ version });
const stale = () =>
  new ApiError(409, 'Someone changed this issue. Refresh the board and try again.');

function validateResolution(data) {
  if (needsResolution(data.status) && !data.resolution) {
    throw new ApiError(400, 'Add a resolution note before resolving or closing an issue.');
  }
  if (!needsResolution(data.status)) data.resolution = '';
}

export const list = repository.list;

export async function get(id) {
  if (!/^[a-f0-9]{24}$/i.test(id)) throw new ApiError(400, 'Invalid issue ID.');
  const issue = await repository.find(id);
  if (!issue) throw new ApiError(404, 'Issue not found.');
  return issue;
}

export async function create(input) {
  const data = fields.parse({
    status: 'Open',
    priority: 'Medium',
    project: 'Web app',
    assignee: '',
    description: '',
    resolution: '',
    ...input,
  });
  validateResolution(data);
  return repository.create({
    ...data,
    key: 'IF-' + randomUUID().slice(0, 8).toUpperCase(),
    history: [{ summary: 'Created as ' + data.status, note: data.resolution }],
  });
}

export async function update(id, input) {
  const { version: expected, ...changes } = patchSchema.parse(input);
  const issue = await get(id);
  if (expected !== issue.version) throw stale();
  const previous = issue.status;
  const previousNote = issue.resolution;
  issue.set(changes);
  validateResolution(issue);
  const changed = Object.keys(fields.shape).filter((key) => issue.isModified(key));
  if (!changed.length) return issue;
  const summary =
    previous !== issue.status ? previous + ' → ' + issue.status : 'Updated ' + changed.join(', ');
  issue.history.push({
    summary,
    note: previousNote !== issue.resolution ? issue.resolution : '',
  });
  // Mongoose checks the version again during the write, after the initial read.
  return repository.save(issue);
}

export async function remove(id, input) {
  const expected = version.parse(input?.version);
  await get(id);
  if (!(await repository.remove(id, expected))) throw stale();
}
