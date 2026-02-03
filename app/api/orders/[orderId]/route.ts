import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: { orderId: string } }
) {
  try {
    const clientId = req.headers.get("client-id");
    const { orderId } = params;

    if (!clientId || !orderId) {
      return NextResponse.json(
        { error: "Missing client-id or orderId" },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        clientId: clientId, // 🔐 ownership check
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      status: order.status,
      fulfillmentId: order.fulfillmentId,
      createdAt: order.createdAt,
    });

  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to fetch order" },
      { status: 500 }
    );
  }
}
