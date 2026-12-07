import mongoose, { Schema, type Document, type Model } from "mongoose";
import { HOUSES, type HouseName } from "@/lib/houses";

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  username: string;
  usernameLower: string;
  passwordHash: string;
  role: "director" | "student";
  house: HouseName | null;
  isPrefect: boolean;
  quizScore: number | null;
  quizTimeSeconds: number | null;
  quizCompletedAt: Date | null;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 32,
      unique: true,
    },
    usernameLower: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["director", "student"],
      default: "student",
      required: true,
    },
    house: {
      type: String,
      enum: [...HOUSES, null],
      default: null,
      index: true,
    },
    isPrefect: {
      type: Boolean,
      default: false,
    },
    quizScore: {
      type: Number,
      default: null,
    },
    quizTimeSeconds: {
      type: Number,
      default: null,
    },
    quizCompletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

UserSchema.pre("validate", function (next) {
  if (this.username) {
    this.usernameLower = this.username.trim().toLowerCase();
  }
  next();
});

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
