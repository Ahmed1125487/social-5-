import { authentication } from "./../../middleware/authentication.middleware";
import { responseFormatter } from "./../../middleware/response.middleware";
import { validation } from "./../../middleware/validation.middleware";
import { NextFunction, Request, Response, Router } from "express";
import { notificationCrudService } from "./notification.service";
import * as validators from "./notification.validation";

const router = Router({ strict: true, caseSensitive: true });

router.use(authentication());

router.get(
  "/",
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await notificationCrudService.findMine(req.user);
    return { data };
  }),
);

// fixed path, so it has to come before "/:notificationId/seen"
router.patch(
  "/seen",
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await notificationCrudService.markAllSeen(req.user);
    return { data };
  }),
);

router.patch(
  "/:notificationId/seen",
  validation(validators.notificationParam),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    const data = await notificationCrudService.markSeen(
      req.validate.params.notificationId,
      req.user,
    );
    return { data };
  }),
);

router.delete(
  "/:notificationId",
  validation(validators.notificationParam),
  responseFormatter(async (req: Request, res: Response, next: NextFunction) => {
    await notificationCrudService.delete(
      req.validate.params.notificationId,
      req.user,
    );
    return { data: { deleted: true } };
  }),
);

export default router;
