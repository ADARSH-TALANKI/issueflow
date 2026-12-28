import Issue from '../models/Issue.js';

export const list = () => Issue.find().sort({ updatedAt: -1 }).lean();
export const find = (id) => Issue.findById(id);
export const create = (fields) => Issue.create(fields);
export const save = (issue) => issue.save();
export const remove = (id, version) => Issue.findOneAndDelete({ _id: id, version });
