import { NextResponse } from "next/server";
import Stripe from "stripe";
import { supabase } from "@/lib/supabase";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY!;
const appUrl = process.env.NEXT_PUBLIC_APP_URL!;
const stripe = new Stripe(stripeSecretKey, { apiVersion: "2025-06-30.basil" });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { price, userId, userEmail } = body;

    if (!price || !userId || !userEmail) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    const numericPrice = Number(price);
    if (isNaN(numericPrice) || numericPrice <= 0) {
      return NextResponse.json({ error: "Invalid price" }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "inr",
            product_data: {
              name: "Mantrana Pro Subscription",
              description: "Unlimited generations for pro users",
            },
            unit_amount: numericPrice * 100,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      customer_email: userEmail,
      billing_address_collection: "required",
      success_url: `${appUrl}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/upgrade?canceled=true`,
      metadata: { userId },
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error("❌ Stripe error:", err.message);
    return NextResponse.json({ error: "Failed to create Stripe session" }, { status: 500 });
  }
}
