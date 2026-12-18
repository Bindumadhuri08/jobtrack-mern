import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    email: {
      type: String,
      required: true,
      unique: true, // creates a unique index: duplicate emails fail with code 11000
      lowercase: true,
      trim: true,
    },
    // select: false -> the hash is never returned by queries unless asked for with .select('+password')
    password: { type: String, required: true, minlength: 8, select: false },
  },
  { timestamps: true },
);

// Hash the password before saving, but only when it was set or changed.
// Async middleware: Mongoose waits for the returned promise (no next() needed).
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Shape of a user in API responses: id instead of _id, never the password.
userSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.password;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
