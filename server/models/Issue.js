import mongoose from 'mongoose';
import { statuses, priorities, projects, needsResolution } from '../../shared/options.js';

const changeSchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    summary: { type: String, required: true },
    note: String,
  },
  { _id: false },
);

const issueSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, required: true },
    title: { type: String, trim: true, required: true, minlength: 3, maxlength: 120 },
    description: { type: String, maxlength: 3000, default: '' },
    assignee: { type: String, maxlength: 60, default: '' },
    project: { type: String, enum: projects, required: true },
    priority: { type: String, enum: priorities, required: true },
    status: { type: String, enum: statuses, required: true },
    resolution: {
      type: String,
      maxlength: 1000,
      default: '',
      required() {
        return needsResolution(this.status);
      },
    },
    history: [changeSchema],
  },
  { timestamps: true, optimisticConcurrency: true, versionKey: 'version' },
);

issueSchema.index({ updatedAt: -1 });
export default mongoose.model('Issue', issueSchema);
