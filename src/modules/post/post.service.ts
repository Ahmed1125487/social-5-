import {
  ForBiddenException,
  NotFoundException,
  BadRequestException,
} from "./../../Common/exception";
import {
  CommentRepository,
  NotificationRepository,
  PostRepository,
} from "./../../Common/repository";
import { NotificationTypeEnum } from "./../../Common/enum";
import { HUser } from "./../../DB/model/user.model";
import mongoose from "mongoose";

const toPostId = (id: string): mongoose.Types.ObjectId => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new BadRequestException("Invalid post ID");
  }
  return new mongoose.Types.ObjectId(id);
};

export class PostService {
  private readonly postRepository = new PostRepository();
  private readonly commentRepository = new CommentRepository();
  private readonly notificationRepository = new NotificationRepository();

  async create(content: string, user: HUser) {
    return await this.postRepository.createOne({
      data: { content, owner: user._id },
    });
  }

  async findMine(user: HUser) {
    return await this.postRepository.find({
      filter: { owner: user._id },
      options: { sort: { createdAt: -1 } },
    });
  }

  async findFeed(page: number, limit: number) {
    return await this.postRepository.paginate({
      filter: {},
      options: {
        sort: { createdAt: -1 },
        populate: [{ path: "owner", select: "firstName lastName image" }],
      },
      page,
      limit,
    });
  }

  async findById(id: string) {
    const post = await this.postRepository.findById({ id: toPostId(id) });
    if (!post) throw new NotFoundException("Post not found");
    return post;
  }

  // loads the post and makes sure `user` is the one who wrote it
  private async findOwned(id: string, user: HUser, action: string) {
    const post = await this.findById(id);
    if (!post.owner.equals(user._id)) {
      throw new ForBiddenException(`Only the post owner can ${action} it`);
    }
    return post;
  }

  async update(id: string, content: string, user: HUser) {
    const post = await this.findOwned(id, user, "update");
    post.content = content;
    return await post.save();
  }

  async delete(id: string, user: HUser) {
    const post = await this.findOwned(id, user, "delete");
    // soft delete: hide the post, all its comments/replies and their notifications
    const deleted_at = new Date();
    const comments = await this.commentRepository.find({
      filter: { post: post._id },
      options: { select: "_id" },
    });
    if (comments.length) {
      const commentIds = comments.map((comment) => comment._id);
      await this.notificationRepository.updateMany({
        filter: { target_id: { $in: commentIds } },
        update: { $set: { deleted_at } },
      });
      await this.commentRepository.updateMany({
        filter: { _id: { $in: commentIds } },
        update: { $set: { deleted_at } },
      });
    }
    await this.postRepository.updateOne({
      filter: { _id: post._id },
      update: { $set: { deleted_at } },
    });
  }

  async createComment(
    postId: string,
    content: string,
    user: HUser,
    parentId?: string,
  ) {
    const post = await this.findById(postId);

    // a reply must point to a comment that lives on the same post
    let parent;
    if (parentId) {
      parent = await this.commentRepository.findById({
        id: toPostId(parentId),
      });
      if (!parent || !parent.post.equals(post._id)) {
        throw new NotFoundException("Parent comment not found on this post");
      }
    }

    const comment = await this.commentRepository.createOne({
      data: {
        content,
        post: post._id,
        owner: user._id,
        parent_id: parent?._id ?? null,
      },
    });

    // a reply notifies the owner of the comment, a comment notifies the post owner
    const recipientId = parent?.owner ?? post.owner;
    if (!recipientId.equals(user._id)) {
      await this.notificationRepository.createOne({
        data: {
          recipient_id: recipientId,
          sender_id: user._id,
          type: parent
            ? NotificationTypeEnum.REPLY
            : NotificationTypeEnum.COMMENT,
          target_id: comment._id,
        },
      });
    }
    return comment;
  }

  // main comments first (parent_id = null), then the replies level by level
  async findComments(postId: string) {
    const post = await this.findById(postId);
    const comments = await this.commentRepository.find({
      filter: { post: post._id, parent_id: null },
      options: { sort: { createdAt: -1 } },
    });

    const tree = comments.map((comment) => ({
      ...comment.toObject(),
      replies: [] as any[],
    }));
    const nodes = new Map<string, any>(
      tree.map((node) => [node._id.toString(), node]),
    );

    let parentIds = comments.map((comment) => comment._id);
    while (parentIds.length) {
      const replies = await this.commentRepository.find({
        filter: { post: post._id, parent_id: { $in: parentIds } },
        options: { sort: { createdAt: 1 } },
      });
      parentIds = [];
      for (const reply of replies) {
        const node = { ...reply.toObject(), replies: [] as any[] };
        nodes.get(reply.parent_id!.toString())?.replies.push(node);
        nodes.set(reply._id.toString(), node);
        parentIds.push(reply._id);
      }
    }
    return tree;
  }
}

export const postService = new PostService();
