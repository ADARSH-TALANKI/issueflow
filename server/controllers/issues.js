import * as issues from '../services/issues.js';

export async function list(req, res) {
  res.json(await issues.list());
}

export async function get(req, res) {
  res.json(await issues.get(req.params.id));
}

export async function create(req, res) {
  res.status(201).json(await issues.create(req.body));
}

export async function update(req, res) {
  res.json(await issues.update(req.params.id, req.body));
}

export async function remove(req, res) {
  await issues.remove(req.params.id, req.body);
  res.status(204).end();
}
