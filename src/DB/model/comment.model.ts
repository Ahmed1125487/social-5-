import { IComment } from "./../../Common/interface/comment.interface";
import mongoose, { HydratedDocument } from "mongoose";
import { softDeletePlugin } from "./../plugin/soft-delete.plugin";

const commentSchema = new mongoose.Schema<IComment>(
  {
    content: { type: String, required: true, trim: true, maxLength: 2000 },
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // null = main comment, otherwise the comment this one replies to
    parent_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
    },
    deleted_at: { type: Date, default: null },
  },
  { timestamps: true },
);

// comments are always read per post, main comments first then their replies
commentSchema.index({ post: 1, parent_id: 1, createdAt: -1 });

commentSchema.plugin(softDeletePlugin);

export const CommentModel: mongoose.Model<IComment> =
  (mongoose.models.Comment as mongoose.Model<IComment> | undefined) ??
  mongoose.model<IComment>("Comment", commentSchema);
export type HComment = HydratedDocument<IComment>;
