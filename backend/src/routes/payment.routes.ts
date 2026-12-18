import { Router, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { CollectionRequest } from '../models/CollectionRequest.js';
import { Payment } from '../models/Payment.js';
import { getStripe } from '../config/stripe.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification, notifyAllAdmins } from '../utils/notification.js';

const router = Router();

async function finalizePaidSession(params: {
  requestId: string;
  sessionId: string;
  transactionId: string;
  amountPaidDollars: number;
  gatewayResponse: Record<string, unknown>;
}) {
  const { requestId, sessionId, transactionId, amountPaidDollars, gatewayResponse } =
    params;

  // Idempotency guard: check if already processed
  const existingPaidByTx = await Payment.findOne({
    $or: [{ stripeSessionId: sessionId }, ...(transactionId ? [{ transactionId }] : [])],
    status: 'PAID',
  });
  if (existingPaidByTx) {
    const reqDoc = await CollectionRequest.findById(requestId).lean();
    return { alreadyProcessed: true, payment: existingPaidByTx, request: reqDoc };
  }

  // Atomic lock on CollectionRequest so multiple concurrent verify calls cannot mark it PAID twice
  const updatedRequest = await CollectionRequest.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(requestId),
      paymentStatus: { $ne: 'PAID' },
    },
    {
      $set: {
        paymentStatus: 'PAID',
        status: 'PAID',
      },
    },
    { new: true }
  );

  if (!updatedRequest) {
    const existingReq = await CollectionRequest.findById(requestId).lean();
    const existingPayment = await Payment.findOne({
      requestId: new mongoose.Types.ObjectId(requestId),
      status: 'PAID',
    }).lean();
    return {
      alreadyProcessed: true,
      payment: existingPayment,
      request: existingReq,
    };
  }

  const payment = await Payment.findOneAndUpdate(
    { stripeSessionId: sessionId },
    {
      $set: {
        requestId: updatedRequest._id,
        requestNumber: updatedRequest.requestNumber,
        customerId: updatedRequest.customerId,
        amount: amountPaidDollars,
        currency: 'bdt',
        paymentMethod: 'stripe',
        transactionId: transactionId || sessionId,
        status: 'PAID',
        paidAt: new Date(),
        gatewayResponse,
      },
    },
    { upsert: true, new: true }
  );

  await Promise.all([
    createNotification({
      userId: updatedRequest.customerId,
      title: 'Payment Verified & Completed',
      message: `Payment of ৳${amountPaidDollars.toFixed(2)} for ${updatedRequest.requestNumber} succeeded.`,
      type: 'PAYMENT_COMPLETED',
      relatedRequestId: updatedRequest._id,
      relatedRequestNumber: updatedRequest.requestNumber,
    }),
    notifyAllAdmins({
      title: 'Payment Received',
      message: `Customer paid ৳${amountPaidDollars.toFixed(2)} for request ${updatedRequest.requestNumber}.`,
      type: 'PAYMENT_COMPLETED',
      relatedRequestId: updatedRequest._id,
      relatedRequestNumber: updatedRequest.requestNumber,
    }),
    ...(updatedRequest.assignedOperatorId
      ? [
          createNotification({
            userId: updatedRequest.assignedOperatorId,
            title: 'Payment Confirmed — Ready for Recycling',
            message: `Customer paid for ${updatedRequest.requestNumber}. You can now record waste sorting and recycling.`,
            type: 'PAYMENT_COMPLETED',
            relatedRequestId: updatedRequest._id,
            relatedRequestNumber: updatedRequest.requestNumber,
          }),
        ]
      : []),
  ]);

  return { alreadyProcessed: false, payment, request: updatedRequest };
}

// Stripe webhook handler (exported separately so app.ts can mount with express.raw)
export async function stripeWebhookHandler(req: Request, res: Response) {
  try {
    const stripe = getStripe();
    const signature = req.headers['stripe-signature'];
    if (!signature || !env.stripeWebhookSecret) {
      res.status(400).send('Missing Stripe signature or webhook secret');
      return;
    }

    const event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      env.stripeWebhookSecret
    );

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      if (session.payment_status === 'paid' && session.metadata?.requestId) {
        const txId =
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : session.payment_intent?.id || session.id;
        await finalizePaidSession({
          requestId: session.metadata.requestId,
          sessionId: session.id,
          transactionId: txId,
          amountPaidDollars: (session.amount_total || 0) / 100,
          gatewayResponse: {
            eventId: event.id,
            paymentStatus: session.payment_status,
          },
        });
      }
    } else if (event.type === 'checkout.session.async_payment_failed') {
      const session = event.data.object;
      await Payment.findOneAndUpdate(
        { stripeSessionId: session.id, status: { $ne: 'PAID' } },
        { $set: { status: 'FAILED', failureReason: 'Async payment failed' } }
      );
      if (session.metadata?.requestId) {
        await CollectionRequest.findOneAndUpdate(
          { _id: session.metadata.requestId, paymentStatus: { $ne: 'PAID' } },
          { $set: { paymentStatus: 'FAILED' } }
        );
      }
    }

    res.json({ received: true });
  } catch (err) {
    console.error('Stripe Webhook Error:', err);
    res.status(400).send(`Webhook Error: ${(err as Error).message}`);
  }
}

router.post(
  '/create-checkout-session',
  authenticateJWT,
  requireRole('customer'),
  asyncHandler(async (req, res) => {
    const { requestId } = z
      .object({ requestId: z.string().min(1) })
      .parse(req.body);

    const customerId = new mongoose.Types.ObjectId(req.user!.id);
    const request = await CollectionRequest.findOne({
      _id: requestId,
      customerId,
    });

    if (!request) {
      res
        .status(404)
        .json({ success: false, message: 'Collection request not found' });
      return;
    }

    if (request.paymentStatus === 'PAID' || request.status === 'PAID' || request.status === 'COMPLETED') {
      res.status(400).json({
        success: false,
        message: 'This collection request has already been paid.',
      });
      return;
    }

    if (request.status !== 'AWAITING_PAYMENT') {
      res.status(400).json({
        success: false,
        message: `Payment is only allowed when status is AWAITING_PAYMENT (current: ${request.status}).`,
      });
      return;
    }

    const existingPaid = await Payment.exists({
      requestId: request._id,
      status: 'PAID',
    });
    if (existingPaid) {
      res.status(400).json({
        success: false,
        message: 'Duplicate payment prevented: a successful payment already exists.',
      });
      return;
    }

    const finalAmount = request.finalTotalFee ?? 0;
    if (finalAmount <= 0) {
      res.status(400).json({
        success: false,
        message: 'Final fee must be greater than zero to process payment.',
      });
      return;
    }

    const stripe = getStripe();
    // Stripe requires a minimum equivalent to ~$0.50 USD (~65 BDT)
    const amountPoisha = Math.max(6500, Math.round(finalAmount * 100));

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: req.user!.email,
      client_reference_id: request._id.toString(),
      line_items: [
        {
          price_data: {
            currency: 'bdt',
            unit_amount: amountPoisha,
            product_data: {
              name: `Waste Collection Fee - ${request.requestNumber}`,
              description: `Collection across ${request.items
                .map((i) => `${i.categoryName} (${i.actualWeightKg} kg)`)
                .join(', ')}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        requestId: request._id.toString(),
        requestNumber: request.requestNumber,
        customerId: req.user!.id,
      },
      success_url: `${env.frontendUrl}/dashboard/payments/success?session_id={CHECKOUT_SESSION_ID}&request_id=${request._id.toString()}`,
      cancel_url: `${env.frontendUrl}/dashboard/payments/cancel?session_id={CHECKOUT_SESSION_ID}&request_id=${request._id.toString()}`,
    });

    await Payment.create({
      requestId: request._id,
      requestNumber: request.requestNumber,
      customerId,
      amount: finalAmount,
      currency: 'bdt',
      paymentMethod: 'stripe',
      stripeSessionId: session.id,
      status: 'PENDING',
    });

    request.paymentStatus = 'PENDING';
    await request.save();

    res.json({
      success: true,
      data: {
        sessionId: session.id,
        checkoutUrl: session.url,
      },
    });
  })
);

router.post(
  '/verify-session',
  authenticateJWT,
  requireRole('customer'),
  asyncHandler(async (req, res) => {
    const { sessionId } = z
      .object({ sessionId: z.string().min(1, 'Session ID is required') })
      .parse(req.body);

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent'],
    });

    if (!session || session.metadata?.customerId !== req.user!.id) {
      res.status(403).json({
        success: false,
        message: 'Unauthorized payment session verification attempt.',
      });
      return;
    }

    const requestId = session.metadata?.requestId;
    if (!requestId) {
      res.status(400).json({
        success: false,
        message: 'Invalid Stripe session metadata.',
      });
      return;
    }

    if (session.payment_status !== 'paid') {
      await Payment.findOneAndUpdate(
        { stripeSessionId: session.id, status: { $ne: 'PAID' } },
        {
          $set: {
            status: 'FAILED',
            failureReason: `Payment status from Stripe: ${session.payment_status}`,
          },
        }
      );
      await CollectionRequest.findOneAndUpdate(
        { _id: requestId, paymentStatus: { $ne: 'PAID' } },
        { $set: { paymentStatus: 'FAILED' } }
      );

      res.status(400).json({
        success: false,
        message: 'Payment has not been completed or verified with Stripe.',
      });
      return;
    }

    const paymentIntent = session.payment_intent;
    const transactionId =
      typeof paymentIntent === 'string'
        ? paymentIntent
        : paymentIntent?.id || session.id;

    const amountPaidDollars = Number(
      ((session.amount_total || 0) / 100).toFixed(2)
    );

    const result = await finalizePaidSession({
      requestId,
      sessionId: session.id,
      transactionId,
      amountPaidDollars,
      gatewayResponse: {
        paymentStatus: session.payment_status,
        paymentIntentId: transactionId,
        customerEmail: session.customer_details?.email,
      },
    });

    res.json({
      success: true,
      message: result.alreadyProcessed
        ? 'Payment was already verified.'
        : 'Payment verified successfully!',
      data: result,
    });
  })
);

router.post(
  '/mark-cancelled',
  authenticateJWT,
  requireRole('customer'),
  asyncHandler(async (req, res) => {
    const { sessionId, requestId } = z
      .object({
        sessionId: z.string().optional(),
        requestId: z.string().optional(),
      })
      .parse(req.body);

    const customerId = new mongoose.Types.ObjectId(req.user!.id);

    if (sessionId) {
      await Payment.findOneAndUpdate(
        { stripeSessionId: sessionId, customerId, status: 'PENDING' },
        {
          $set: {
            status: 'CANCELLED',
            failureReason: 'Payment cancelled by customer',
          },
        }
      );
    }

    if (requestId) {
      await CollectionRequest.findOneAndUpdate(
        {
          _id: requestId,
          customerId,
          paymentStatus: { $ne: 'PAID' },
        },
        { $set: { paymentStatus: 'UNPAID' } }
      );
    }

    res.json({
      success: true,
      message: 'Payment cancellation recorded. You can retry payment anytime.',
    });
  })
);

export default router;
