import { BadRequestException, NotFoundException } from "./../../Common/exception";
import { NotificationRepository } from "./../../Common/repository";
import { HUser } from "./../../DB/model/user.model";
import mongoose from "mongoose";

const toNotificationId = (id: string): mongoose.Types.ObjectId => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new BadRequestException("Invalid notification ID");
  }
  return new mongoose.Types.ObjectId(id);
};

export class NotificationCrudService {
  private readonly notificationRepository = new NotificationRepository();

  // my notifications (newest first) + how many of them I haven't seen yet
  async findMine(user: HUser) {
    const filter = { recipient_id: user._id };
    const [notifications, unseenCount] = await Promise.all([
      this.notificationRepository.find({
        filter,
        options: { sort: { created_at: -1 } },
      }),
      this.notificationRepository.countDocuments({
        filter: { ...filter, is_seen: false },
      }),
    ]);
    return { notifications, unseenCount };
  }

  // one notification, on click
  async markSeen(id: string, user: HUser) {
    const notification = await this.notificationRepository.findOneAndUpdate({
      filter: {
        notification_id: toNotificationId(id),
        recipient_id: user._id,
      },
      update: { $set: { is_seen: true } },
    });
    if (!notification) throw new NotFoundException("Notification not found");
    return notification;
  }

  // all of them at once
  async markAllSeen(user: HUser) {
    const result = await this.notificationRepository.updateMany({
      filter: { recipient_id: user._id, is_seen: false },
      update: { $set: { is_seen: true } },
    });
    return { updated: result.modifiedCount };
  }

  async delete(id: string, user: HUser) {
    // soft delete: only the recipient can remove it
    const notification = await this.notificationRepository.findOneAndUpdate({
      filter: {
        notification_id: toNotificationId(id),
        recipient_id: user._id,
      },
      update: { $set: { deleted_at: new Date() } },
    });
    if (!notification) throw new NotFoundException("Notification not found");
    return notification;
  }
}

export const notificationCrudService = new NotificationCrudService();
