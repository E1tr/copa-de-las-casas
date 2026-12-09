import mongoose, { Schema, type Document, type Model } from "mongoose";
import { HOUSES, type HouseName } from "@/lib/houses";
import type { AzkabanCardKind } from "@/lib/azkaban-cards";

export interface IAzkabanPoolCard {
  id: string;
  title: string;
  description: string;
  points: number;
  kind: AzkabanCardKind;
  emoji: string;
}

export interface IAzkabanResult {
  userId: mongoose.Types.ObjectId;
  username: string;
  house: HouseName | null;
  outcomeTitle: string;
  outcomeDescription: string;
  outcomeEmoji: string;
  outcomeKind: AzkabanCardKind;
  points: number;
  rolledAt: Date;
}

export interface IAzkabanEvent extends Document {
  _id: mongoose.Types.ObjectId;
  active: boolean;
  title: string;
  description: string;
  pool: IAzkabanPoolCard[];
  results: IAzkabanResult[];
  createdBy: mongoose.Types.ObjectId;
  createdByName: string;
  proportionalApplied: boolean;
  closedAt: Date | null;
  createdAt: Date;
}

const AzkabanPoolCardSchema = new Schema<IAzkabanPoolCard>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    points: { type: Number, required: true },
    kind: {
      type: String,
      enum: ["bonus", "penalty", "special"],
      default: "special",
    },
    emoji: { type: String, default: "⚡" },
  },
  { _id: false }
);

const AzkabanResultSchema = new Schema<IAzkabanResult>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    house: {
      type: String,
      enum: [...HOUSES, null],
      default: null,
    },
    outcomeTitle: {
      type: String,
      required: true,
      trim: true,
    },
    outcomeDescription: {
      type: String,
      default: "",
      trim: true,
    },
    outcomeEmoji: {
      type: String,
      default: "⚡",
    },
    outcomeKind: {
      type: String,
      enum: ["bonus", "penalty", "special"],
      default: "special",
    },
    points: {
      type: Number,
      required: true,
    },
    rolledAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const AzkabanEventSchema = new Schema<IAzkabanEvent>(
  {
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 280,
    },
    pool: {
      type: [AzkabanPoolCardSchema],
      default: [],
    },
    results: {
      type: [AzkabanResultSchema],
      default: [],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdByName: {
      type: String,
      required: true,
      trim: true,
    },
    proportionalApplied: {
      type: Boolean,
      default: false,
    },
    closedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

AzkabanEventSchema.index({ active: 1, createdAt: -1 });

export const AzkabanEvent: Model<IAzkabanEvent> =
  mongoose.models.AzkabanEvent ||
  mongoose.model<IAzkabanEvent>("AzkabanEvent", AzkabanEventSchema);
