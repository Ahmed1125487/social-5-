import { ISoftDeletable } from "./soft-delete.interface";
import { NotificationTypeEnum } from "./../enum/notification.enum";
import mongoose from "mongoose";

export interface INotification extends ISoftDeletable {
  notification_id: mongoose.Types.ObjectId;
  recipient_id: mongoose.Types.ObjectId;
  sender_id: mongoose.Types.ObjectId;
  type: NotificationTypeEnum;
  target_id: mongoose.Types.ObjectId;
  is_seen: boolean;
  created_at: Date;
}
