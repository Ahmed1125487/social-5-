import { ISoftDeletable } from "./soft-delete.interface";
import mongoose from "mongoose";

export interface IComment extends ISoftDeletable {
  content: string;
  post: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  parent_id?: mongoose.Types.ObjectId | null;
  createdAt?: Date;
  updatedAt?: Date;
}
