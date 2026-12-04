import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    password: z.string().min(6, "Password must be at least 6 characters").max(100),
    role: z.enum(["farmer", "buyer"]),
    phone: z.string().trim().max(30).optional(),
    farmName: z.string().trim().max(150).optional(),
    location: z
      .object({
        district: z.string().trim().max(100).optional(),
        town: z.string().trim().max(100).optional(),
        address: z.string().trim().max(250).optional(),
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "farmer" && (!data.farmName || data.farmName.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["farmName"],
        message: "Farm name is required for farmer accounts",
      });
    }
  });

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  farmName: z.string().trim().max(150).optional(),
  location: z
    .object({
      district: z.string().trim().max(100).optional(),
      town: z.string().trim().max(100).optional(),
      address: z.string().trim().max(250).optional(),
    })
    .optional(),
});
