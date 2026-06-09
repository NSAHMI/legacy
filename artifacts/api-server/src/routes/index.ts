import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import customersRouter from "./customers";
import accountsRouter from "./accounts";
import invoicesRouter from "./invoices";
import journalsRouter from "./journals";
import ledgerRouter from "./ledger";
import reportsRouter from "./reports";
import notificationsRouter from "./notifications";
import auditRouter from "./audit";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/dashboard", dashboardRouter);
router.use("/customers", customersRouter);
router.use("/accounts", accountsRouter);
router.use("/invoices", invoicesRouter);
router.use("/journals", journalsRouter);
router.use("/ledger", ledgerRouter);
router.use("/reports", reportsRouter);
router.use("/notifications", notificationsRouter);
router.use("/audit", auditRouter);

export default router;
