import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }
    const user = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user.length) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    // For demo: accept "password" as password for any user
    if (password !== "password") {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const { passwordHash: _, ...safeUser } = user[0];
    res.json({ user: { ...safeUser, createdAt: safeUser.createdAt.toISOString() }, token: `demo-token-${user[0].id}` });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/logout", (_req, res) => {
  res.json({ success: true });
});

router.get("/me", async (req, res) => {
  try {
    // Extract user from Authorization header token
    const auth = req.headers.authorization;
    const token = auth?.replace("Bearer ", "");
    if (!token || !token.startsWith("demo-token-")) {
      // Return first user as fallback for demo
      const users = await db.select().from(usersTable).limit(1);
      if (!users.length) { res.status(401).json({ error: "Unauthorized" }); return; }
      const { passwordHash: _, ...safeUser } = users[0];
      res.json({ ...safeUser, createdAt: safeUser.createdAt.toISOString() });
      return;
    }
    const userId = parseInt(token.replace("demo-token-", ""), 10);
    const users = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!users.length) { res.status(401).json({ error: "Unauthorized" }); return; }
    const { passwordHash: _, ...safeUser } = users[0];
    res.json({ ...safeUser, createdAt: safeUser.createdAt.toISOString() });
  } catch (err) {
    logger.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
