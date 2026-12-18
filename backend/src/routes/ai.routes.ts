import { Router } from 'express';
import { z } from 'zod';
import { getGeminiClient } from '../config/gemini.js';
import { env } from '../config/env.js';
import { WasteCategory } from '../models/WasteCategory.js';
import { ServiceArea } from '../models/ServiceArea.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(2000),
      })
    )
    .min(1, 'At least one message is required')
    .max(20),
});

router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const parsed = chatSchema.parse(req.body);

    const [categories, areas] = await Promise.all([
      WasteCategory.find({ isActive: true }).sort({ name: 1 }).lean(),
      ServiceArea.find({ isActive: true }).sort({ city: 1, name: 1 }).lean(),
    ]);

    const categoryContext = categories.length
      ? categories
          .map(
            (c) =>
              `- ${c.name} (৳${c.pricePerKg}/kg): ${c.description}. Accepted examples: ${
                c.acceptedItems?.length ? c.acceptedItems.join(', ') : 'General items in this category'
              }`
          )
          .join('\n')
      : 'No active waste categories are currently configured.';

    const areaContext = areas.length
      ? areas.map((a) => `${a.name} (${a.city})`).join(', ')
      : 'Standard city coverage areas';

    const systemInstruction = `You are EcoCycle AI, a helpful, concise, and accurate Smart Waste Collection & Recycling Platform Assistant.

Your responsibilities:
1. Explain waste categories accepted by our platform and suggest the best matching category based on what the user describes.
2. Explain how plastic, paper, glass, metal, e-waste, and organic waste are sorted and recycled, plus practical waste reduction tips.
3. Guide customers through the platform workflow:
   Step 1: Submit a waste collection request (select active categories, enter estimated weight in kg, choose an active service area & date).
   Step 2: Admin reviews, approves, and assigns an Operator.
   Step 3: Operator confirms the pickup schedule.
   Step 4: Operator collects the waste and records the actual weight.
   Step 5: Backend calculates the final fee (Actual Weight x Saved Price/kg) and notifies the customer.
   Step 6: Customer pays securely online via Stripe.
   Step 7: Operator sorts waste into recyclable vs non-recyclable quantities and sends it to a recycling center, completing the request.

Current active waste categories in our platform:
${categoryContext}

Current active service areas:
${areaContext}

STRICT RULES:
- NEVER invent, guess, or fabricate user collection requests, request numbers, payment records, transaction IDs, or platform statistics.
- If a user asks about their personal request status or payment details, instruct them to check their Customer Dashboard (/dashboard/requests or /dashboard/payments).
- Keep answers friendly, structured, and easy to read.`;

    const ai = getGeminiClient();

    const contents = parsed.messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents,
      config: {
        systemInstruction,
        temperature: 0.5,
        maxOutputTokens: 700,
      },
    });

    const reply =
      response.text ||
      'I am sorry, I could not generate a response right now. Please try again.';

    res.json({
      success: true,
      data: {
        reply,
      },
    });
  })
);

export default router;
