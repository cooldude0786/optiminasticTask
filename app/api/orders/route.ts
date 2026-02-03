import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function POST(req: Request) {
  try {
    const clientId = req.headers.get("client-id");
    const { amount } = await req.json();

    // 1. Basic validation
    if (!clientId || typeof amount !== "number" || amount <= 0) {
      return NextResponse.json(
        { error: "Invalid client-id or amount" },
        { status: 400 }
      );
    }

    // 2. Atomic DB transaction
    const order = await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({
        where: { clientId },
      });

      if (!wallet) throw new Error("Wallet not found");

      if (wallet.balance.lt(amount)) {
        throw new Error("Insufficient balance");
      }

      // Deduct wallet
      await tx.wallet.update({
        where: { clientId },
        data: {
          balance: { decrement: amount },
        },
      });

      // Create order
      const order = await tx.order.create({
        data: {
          clientId,
          amount,
          status: "CREATED",
        },
      });

      // Ledger entry
      await tx.ledger.create({
        data: {
          clientId,
          amount,
          type: "DEBIT",
          source: "ORDER",
          referenceId: order.id,
        },
      });

      return order;
    });

    // 3. Call fulfillment API
    const res = await fetch("https://jsonplaceholder.typicode.com/posts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId: clientId,
        title: order.id,
      }),
    });

    const data = await res.json();

    // 4. Store fulfillment id
    await prisma.order.update({
      where: { id: order.id },
      data: {
        fulfillmentId: String(data.id),
      },
    });

    return NextResponse.json({
      message: "Order created successfully",
      orderId: order.id,
      fulfillmentId: data.id,
    });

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
