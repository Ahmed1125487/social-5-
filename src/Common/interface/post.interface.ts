import { PrivacyEnum, ReactionEnum } from "./../enum/post.enum";
import { ISoftDeletable } from "./soft-delete.interface";
import mongoose from "mongoose";

export interface IReaction {
  createdBy: mongoose.Types.ObjectId;
  reaction: ReactionEnum;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IPost extends ISoftDeletable {
  content: string;
  owner: mongoose.Types.ObjectId;
  privacy: PrivacyEnum;
  reactions?: IReaction[];
  createdAt?: Date;
  updatedAt?: Date;
}
