import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function POST(req: Request) {
  try {
    const { client_id, amount } = await req.json();

    // Validation
    if (!client_id || typeof amount !== "number" || amount <= 0) {
      return NextResponse.json(
        { error: "Invalid client_id or amount" },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {

      // 🔒 Row-level lock (prevents concurrent debit)
      await tx.$queryRaw`
        SELECT 1 FROM "Wallet"
        WHERE "clientId" = ${client_id}
        FOR UPDATE
      `;

      const wallet = await tx.wallet.findUnique({
        where: { clientId: client_id },
      });

      if (!wallet) {
        throw new Error("Wallet not found");
      }

      if (wallet.balance.lt(amount)) {
        throw new Error("Insufficient balance");
      }

      // Debit wallet
      await tx.wallet.update({
        where: { clientId: client_id },
        data: {
          balance: { decrement: amount },
        },
      });

      // Ledger entry
      await tx.ledger.create({
        data: {
          clientId: client_id,
          amount,
          type: "DEBIT",
          source: "ADMIN",
        },
      });
    });

    return NextResponse.json({ message: "Wallet debited successfully" });

  } catch (error: unknown) {
  if (error instanceof Error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { error: "Unknown error" },
    { status: 500 }
  );
}
}
