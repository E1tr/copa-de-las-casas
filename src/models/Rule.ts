import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IRule extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  points: number;
  type: "reward" | "penalty";
  createdAt: Date;
}

const RuleSchema = new Schema<IRule>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 240,
    },
    points: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: ["reward", "penalty"],
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const Rule: Model<IRule> =
  mongoose.models.Rule || mongoose.model<IRule>("Rule", RuleSchema);
