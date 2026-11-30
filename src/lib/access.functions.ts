import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isValidAccessCode } from "./access.server";

export const verifyAccessCode = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ code: z.string().regex(/^\d{6}$/) }).parse(input))
  .handler(async ({ data }) => ({ ok: isValidAccessCode(data.code) }));
