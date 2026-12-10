import { IPost, IReaction } from "./../../Common/interface/post.interface";
import { PrivacyEnum, ReactionEnum } from "./../../Common/enum/post.enum";
import { softDeletePlugin } from "./../plugin/soft-delete.plugin";
import mongoose, { HydratedDocument } from "mongoose";

const numericValues = (e: object) =>
  Object.values(e).filter((value) => typeof value === "number");

const reactionSchema = new mongoose.Schema<IReaction>(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reaction: {
      type: Number,
      enum: numericValues(ReactionEnum),
      default: ReactionEnum.LIKE,
    },
  },
  { timestamps: true },
);

const postSchema = new mongoose.Schema<IPost>(
  {
    content: { type: String, required: true, trim: true, maxLength: 5000 },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    privacy: {
      type: Number,
      enum: numericValues(PrivacyEnum),
      default: PrivacyEnum.PUBLIC,
    },
    reactions: [reactionSchema],
    deleted_at: { type: Date, default: null },
  },
  { timestamps: true },
);

// "my posts" and the feed are always newest first
postSchema.index({ owner: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });

postSchema.plugin(softDeletePlugin);

export const PostModel: mongoose.Model<IPost> =
  (mongoose.models.Post as mongoose.Model<IPost> | undefined) ??
  mongoose.model<IPost>("Post", postSchema);
export type HPost = HydratedDocument<IPost>;
