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
      // Ensure wallet exists
      const wallet = await tx.wallet.findUnique({
        where: { clientId: client_id },
      });

      if (!wallet) {
        throw new Error("Wallet not found");
      }

      // Credit wallet
      await tx.wallet.update({
        where: { clientId: client_id },
        data: {
          balance: { increment: amount },
        },
      });

      // Ledger entry
      await tx.ledger.create({
        data: {
          clientId: client_id,
          amount,
          type: "CREDIT",
          source: "ADMIN",
        },
      });
    });

    return NextResponse.json({ message: "Wallet credited successfully" });

  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
