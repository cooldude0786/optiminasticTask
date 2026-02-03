import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET(req: Request) {
  try {
    const clientId = req.headers.get("client-id");

    if (!clientId) {
      return NextResponse.json(
        { error: "Missing client-id header" },
        { status: 400 }
      );
    }

    const wallet = await prisma.wallet.findUnique({
      where: { clientId },
      select: {
        balance: true,
      },
    });

    if (!wallet) {
      return NextResponse.json(
        { error: "Wallet not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      balance: wallet.balance,
    });

  } catch (error: unknown) {
    console.error(error)
    return NextResponse.json(
      { error: "Failed to fetch wallet balance" },
      { status: 500 }
    );
  }
}
