import { languageEnum } from "./../../Common/enum";
import { mongoId } from "./../post/post.validation";
import { z } from "zod";

export const notificationParam = (lang: languageEnum) =>
  z.object({
    params: z.object({ notificationId: mongoId(lang) }),
  });
