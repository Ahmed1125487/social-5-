import {
  BadRequestException,
  ForBiddenException,
  NotFoundException,
} from "./../../Common/exception";
import {
  CommentRepository,
  NotificationRepository,
  PostRepository,
} from "./../../Common/repository";
import { HUser } from "./../../DB/model/user.model";
import mongoose from "mongoose";

const toCommentId = (id: string): mongoose.Types.ObjectId => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new BadRequestException("Invalid comment ID");
  }
  return new mongoose.Types.ObjectId(id);
};

export class CommentService {
  private readonly commentRepository = new CommentRepository();
  private readonly postRepository = new PostRepository();
  private readonly notificationRepository = new NotificationRepository();

  async findById(id: string) {
    const comment = await this.commentRepository.findById({
      id: toCommentId(id),
    });
    if (!comment) {
      throw new NotFoundException("Comment not found");
    }
    return comment;
  }

  async update(id: string, content: string, user: HUser) {
    const comment = await this.findById(id);
    if (!comment.owner.equals(user._id)) {
      throw new ForBiddenException("Only the comment owner can update it");
    }
    comment.content = content;
    return await comment.save();
  }

  async delete(id: string, user: HUser) {
    const comment = await this.findById(id);
    // the comment owner can always delete it, otherwise the post owner can
    const isCommentOwner = comment.owner.equals(user._id);
    if (!isCommentOwner) {
      const post = await this.postRepository.findById({ id: comment.post });
      if (!post) throw new NotFoundException("Post not found");
      if (!post.owner.equals(user._id)) {
        throw new ForBiddenException(
          "Only the comment or post owner can delete it",
        );
      }
    }

    // the comment + every reply under it (replies of replies too)
    const commentIds = [comment._id];
    let parentIds = [comment._id];
    while (parentIds.length) {
      const replies = await this.commentRepository.find({
        filter: { parent_id: { $in: parentIds } },
        options: { select: "_id" },
      });
      parentIds = replies.map((reply) => reply._id);
      commentIds.push(...parentIds);
    }

    // soft delete: the comment, its replies and their notifications
    const deleted_at = new Date();
    await this.notificationRepository.updateMany({
      filter: { target_id: { $in: commentIds } },
      update: { $set: { deleted_at } },
    });
    await this.commentRepository.updateMany({
      filter: { _id: { $in: commentIds } },
      update: { $set: { deleted_at } },
    });
  }
}

export const commentService = new CommentService();
