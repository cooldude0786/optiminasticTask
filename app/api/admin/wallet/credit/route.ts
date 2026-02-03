import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function POST(req: Request) {
    try {
        const { client_id, amount } = await req.json();

        if (!client_id || typeof amount !== "number" || amount <= 0) {
            return NextResponse.json(
                { error: "Invalid client_id or amount" },
                { status: 400 }
            );
        }

        await prisma.$transaction(async (tx) => {

            // 🔒 Lock wallet row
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

            await tx.wallet.update({
                where: { clientId: client_id },
                data: {
                    balance: { increment: amount },
                },
            });

            await tx.ledger.create({
                data: {
                    clientId: client_id,
                    adminId: "admin-1", // later from auth
                    amount,
                    type: "CREDIT",
                    source: "ADMIN",
                },
            });
        });

        return NextResponse.json({ message: "Wallet credited successfully" });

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
