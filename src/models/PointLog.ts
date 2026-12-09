import mongoose, { Schema, type Document, type Model } from "mongoose";
import { HOUSES, type HouseName } from "@/lib/houses";

export interface IPointLog extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  userName: string;
  house: HouseName;
  ruleId: mongoose.Types.ObjectId | null;
  ruleTitle: string;
  note: string;
  points: number;
  isHouseAdjustment: boolean;
  awardedBy: mongoose.Types.ObjectId;
  awardedByName: string;
  monthKey: string;
  createdAt: Date;
}

const PointLogSchema = new Schema<IPointLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    userName: {
      type: String,
      required: true,
      trim: true,
    },
    house: {
      type: String,
      enum: HOUSES,
      required: true,
      index: true,
    },
    ruleId: {
      type: Schema.Types.ObjectId,
      ref: "Rule",
      default: null,
    },
    ruleTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
    },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 280,
    },
    points: {
      type: Number,
      required: true,
    },
    isHouseAdjustment: {
      type: Boolean,
      default: false,
    },
    awardedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    awardedByName: {
      type: String,
      required: true,
      trim: true,
    },
    monthKey: {
      type: String,
      required: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

PointLogSchema.index({ monthKey: 1, createdAt: -1 });

export const PointLog: Model<IPointLog> =
  mongoose.models.PointLog || mongoose.model<IPointLog>("PointLog", PointLogSchema);
