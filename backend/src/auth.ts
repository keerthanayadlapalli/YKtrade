import "dotenv/config";
import jwt from "jsonwebtoken";
import {randomUUID} from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { prisma } from "./db.ts";

const JWT_SECRET = process.env.JWT_SECRET;
if(!JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from .env");
}
type TokenPayload = { userId: string; jti: string; exp: number };
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Please log in" });
    return;
  }

  const token = header.slice("Bearer ".length);

  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, JWT_SECRET!) as TokenPayload;
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  const revoked = await prisma.revokedToken.findUnique({
    where: { tokenId: payload.jti },
  });
  if (revoked) {
    res.status(401).json({ error: "You have logged out. Please log in again" });
    return;
  }

  res.locals.userId = payload.userId;
  res.locals.tokenId = payload.jti;
  res.locals.tokenExpiresAt = new Date(payload.exp * 1000);
  next();
}
export function createToken(userId: string): string {
    return jwt.sign({ userId }, JWT_SECRET!, {
  expiresIn: "1d",
  jwtid: randomUUID(),
});
}