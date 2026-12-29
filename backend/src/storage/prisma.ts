import { Prisma, PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient({ log: ["warn", "error"] });

/** Either the client itself or an open transaction. */
export type Db = PrismaClient | Prisma.TransactionClient;

export function withTransaction<T>(run: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(run, { timeout: 15_000 });
}

export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
