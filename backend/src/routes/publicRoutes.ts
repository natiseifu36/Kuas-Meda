// backend/src/routes/publicRoutes.ts

import { Router } from "express";
import prisma from "../config/prisma";
import {
  availableFields,
  availableSlots,
  fieldBySlug,
} from "../controllers/publicController";

const router = Router();

router.get("/owner-agreement", async (_req, res) => {
  try {
    const agreement = await prisma.ownerAgreementTemplate.findFirst({
      where: { isActive: true },
      orderBy: { approvedAt: "desc" },
      select: { version: true, content: true, approvedAt: true },
    });
    // Temporary test-only placeholder so owner registration can be exercised
    // before the final legal agreement wording is supplied and approved.
    const activeAgreement = agreement || await prisma.ownerAgreementTemplate.upsert({
      where: { version: "TEST-LOREM-1.0" },
      update: { isActive: true },
      create: {
        version: "TEST-LOREM-1.0",
        isActive: true,
        content: [
          "DRAFT PLACEHOLDER — FOR REGISTRATION TESTING ONLY",
          "",
          "This temporary Lorem Ipsum agreement is provided only to test the Kuas-Meda owner-registration workflow. It is not a legal agreement and does not create final commercial, financial, operational, or legal obligations.",
          "",
          "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer non lorem sed justo posuere facilisis. Suspendisse potenti. Donec vitae sem at arcu consequat tincidunt. Praesent blandit, sapien sed volutpat interdum, neque erat tincidunt erat, vitae consequat ipsum urna non nisl.",
          "",
          "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium. Integer feugiat, lectus at facilisis consequat, justo erat posuere mi, vitae malesuada velit lorem non erat.",
          "",
          "The final agreement wording, owner responsibilities, platform responsibilities, subscription and payment terms, cancellation rules, liability provisions, dispute process, and termination conditions will be added after review and approval by Kuas-Meda.",
          "",
          "By accepting this placeholder during testing, the user confirms only that they have viewed the temporary test text. This acceptance must not be treated as acceptance of the final owner agreement.",
          "",
          "END OF TEMPORARY TEST PLACEHOLDER"
        ].join("\n")
      },
      select: { version: true, content: true, approvedAt: true }
    });
    return res.json(activeAgreement);
  } catch (error) {
    console.error("Could not load active owner agreement:", error);
    return res.status(500).json({ message: "Could not load the owner agreement." });
  }
});

router.get("/available-fields", availableFields);
router.get("/field-by-slug", fieldBySlug);
router.get("/available-slots", availableSlots);

export default router;
