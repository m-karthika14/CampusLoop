import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    college: { type: String, required: true, trim: true, maxlength: 120 },
    department: { type: String, trim: true, maxlength: 120 },
    studyYear: { type: Number, min: 1, max: 6 },
    bio: { type: String, trim: true, maxlength: 500 },
    avatarUrl: { type: String, trim: true, maxlength: 2048 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// Serves the student directory's default ordering and its department facet.
userSchema.index({ isActive: 1, name: 1 });

export const User = mongoose.model('User', userSchema);
