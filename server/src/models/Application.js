import mongoose from 'mongoose';

// Shared with the validators so the API and the database agree on allowed values.
export const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];
export const WORK_MODES = ['onsite', 'remote', 'hybrid'];

const applicationSchema = new mongoose.Schema(
  {
    // Owner of the record. Every query filters by this field, so users only see their own data.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    position: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: 'applied' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    workMode: { type: String, enum: WORK_MODES, default: 'onsite' },
    jobUrl: { type: String, trim: true, maxlength: 500, default: '' },
    appliedDate: { type: Date, default: Date.now },
    followUpDate: { type: Date, default: null },
    salary: { type: Number, min: 0, default: null },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true },
);

// Indexes match the most common queries: "my applications, newest first"
// and "my applications with status X".
applicationSchema.index({ user: 1, createdAt: -1 });
applicationSchema.index({ user: 1, status: 1 });

applicationSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Application = mongoose.model('Application', applicationSchema);
