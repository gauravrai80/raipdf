import { NextResponse } from "next/server";
import { z } from "zod";

type ParsedInput<T> =
  | { success: true; data: T }
  | { success: false; response: NextResponse };

type FileRules = {
  extensions: readonly string[];
  mimeTypes: readonly string[];
  maxBytes: number;
};

function bytesFromEnv(name: string, fallback: number) {
  const value = process.env[name];
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const MAX_PDF_BYTES = bytesFromEnv("UPLOAD_MAX_PDF_BYTES", 50 * 1024 * 1024);
const MAX_ENHANCE_PDF_BYTES = bytesFromEnv("UPLOAD_MAX_ENHANCE_PDF_BYTES", 25 * 1024 * 1024);
const MAX_IMAGE_BYTES = bytesFromEnv("UPLOAD_MAX_IMAGE_BYTES", 25 * 1024 * 1024);
const MAX_OFFICE_BYTES = bytesFromEnv("UPLOAD_MAX_OFFICE_BYTES", 50 * 1024 * 1024);

const fileNameSchema = z
  .string()
  .min(1)
  .max(255)
  .regex(/^[^<>:"/\\|?*\u0000-\u001F]+$/);

const pageRangeSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^(all|[1-9]\d*(\s*-\s*[1-9]\d*)?(\s*,\s*[1-9]\d*(\s*-\s*[1-9]\d*)?)*)$/i);

const pageSelectionSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[1-9]\d*(\s*-\s*[1-9]\d*)?(\s*,\s*[1-9]\d*(\s*-\s*[1-9]\d*)?)*$/);

const positiveIntegerStringSchema = z.string().regex(/^[1-9]\d{0,3}$/);
const hexColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

function isFile(value: unknown): value is File {
  return typeof File !== "undefined" && value instanceof File;
}

function getExtension(fileName: string) {
  const lastDot = fileName.lastIndexOf(".");
  return lastDot >= 0 ? fileName.slice(lastDot).toLowerCase() : "";
}

function fileSchema(rules: FileRules) {
  return z.custom<File>(isFile).superRefine((file, ctx) => {
    if (!isFile(file)) {
      ctx.addIssue({ code: "custom", message: "Expected a file upload." });
      return;
    }

    const fileName = fileNameSchema.safeParse(file.name);
    if (!fileName.success) {
      ctx.addIssue({ code: "custom", message: "Invalid file name." });
    }

    if (file.size <= 0 || file.size > rules.maxBytes) {
      ctx.addIssue({ code: "custom", message: "Invalid file size." });
    }

    if (!rules.mimeTypes.includes(file.type)) {
      ctx.addIssue({ code: "custom", message: "Invalid file type." });
    }

    if (!rules.extensions.includes(getExtension(file.name))) {
      ctx.addIssue({ code: "custom", message: "Invalid file extension." });
    }
  });
}

function filesSchema(rules: FileRules, minCount: number, maxCount: number) {
  return z.array(fileSchema(rules)).min(minCount).max(maxCount);
}

function parsePageOrder(value: string, ctx: z.RefinementCtx) {
  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(value);
  } catch {
    ctx.addIssue({ code: "custom", message: "Page order must be valid JSON." });
    return z.NEVER;
  }

  const parsedOrder = z.array(z.number().int().nonnegative()).min(1).max(1000).safeParse(parsedJson);
  if (!parsedOrder.success) {
    ctx.addIssue({ code: "custom", message: "Page order must be an array of page indexes." });
    return z.NEVER;
  }

  if (new Set(parsedOrder.data).size !== parsedOrder.data.length) {
    ctx.addIssue({ code: "custom", message: "Page order must not contain duplicates." });
    return z.NEVER;
  }

  return parsedOrder.data;
}

export function invalidInputResponse(error: z.ZodError) {
  const firstMsg = error.issues[0]?.message;
  const firstField = error.issues[0]?.path?.join(".");
  const friendlyError = firstMsg
    ? firstField ? `${firstField}: ${firstMsg}` : firstMsg
    : "Invalid request input.";

  return NextResponse.json(
    {
      error: friendlyError,
      details: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    },
    { status: 400 }
  );
}

export async function validateJsonRequest<T>(
  req: Request,
  schema: z.ZodType<T>
): Promise<ParsedInput<T>> {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return {
      success: false,
      response: NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }),
    };
  }

  const parsed = schema.safeParse(body);
  return parsed.success
    ? { success: true, data: parsed.data }
    : { success: false, response: invalidInputResponse(parsed.error) };
}

export function validateFormData<T>(
  formData: FormData,
  schema: z.ZodType<T>
): ParsedInput<T> {
  const values: Record<string, unknown> = {};

  for (const key of new Set(formData.keys())) {
    const fieldValues = formData.getAll(key);
    if (fieldValues.length !== 1) {
      return {
        success: false,
        response: NextResponse.json(
          { error: "Invalid request input.", details: [{ field: key, message: "Duplicate field." }] },
          { status: 400 }
        ),
      };
    }

    values[key] = fieldValues[0];
  }

  const parsed = schema.safeParse(values);

  return parsed.success
    ? { success: true, data: parsed.data }
    : { success: false, response: invalidInputResponse(parsed.error) };
}

export function validateFilesFormData<T>(
  formData: FormData,
  schema: z.ZodType<T>,
  fileFields: readonly string[]
): ParsedInput<T> {
  const values: Record<string, unknown> = {};
  const multiFileFields = new Set(fileFields);

  for (const key of new Set(formData.keys())) {
    const fieldValues = formData.getAll(key);
    values[key] = multiFileFields.has(key) ? fieldValues : fieldValues[0];

    if (!multiFileFields.has(key) && fieldValues.length !== 1) {
      return {
        success: false,
        response: NextResponse.json(
          { error: "Invalid request input.", details: [{ field: key, message: "Duplicate field." }] },
          { status: 400 }
        ),
      };
    }
  }

  for (const field of fileFields) {
    values[field] = formData.getAll(field);
  }

  const parsed = schema.safeParse(values);
  return parsed.success
    ? { success: true, data: parsed.data }
    : { success: false, response: invalidInputResponse(parsed.error) };
}

export const emailSchema = z.string().min(3).max(254).email();
export const loginPasswordSchema = z.string().min(1).max(128);
export const newPasswordSchema = z.string().min(6, "Password must be at least 6 characters").max(128);

export const credentialsLoginSchema = z
  .object({
    email: emailSchema,
    password: loginPasswordSchema,
  })
  .strict();

export const registerInputSchema = z
  .object({
    email: emailSchema,
    password: newPasswordSchema,
    name: z
      .string()
      .trim()
      .max(100)
      .optional()
      .or(z.literal("")),
  })
  .strict();

export const forgotPasswordInputSchema = z.object({ email: emailSchema }).strict();

export const resetPasswordInputSchema = z
  .object({
    email: emailSchema,
    token: z.string().length(64).regex(/^[A-Fa-f0-9]+$/),
    newPassword: newPasswordSchema,
  })
  .strict();

export const historyInputSchema = z
  .object({
    operation: z.string().min(1).max(80).regex(/^[A-Za-z0-9 .:_/-]+$/),
  })
  .strict();

export const jobParamsSchema = z.object({ jobId: z.string().uuid() }).strict();

export const pdfFileSchema = fileSchema({
  extensions: [".pdf"],
  mimeTypes: ["application/pdf"],
  maxBytes: MAX_PDF_BYTES,
});

export const enhancePdfFileSchema = fileSchema({
  extensions: [".pdf"],
  mimeTypes: ["application/pdf"],
  maxBytes: MAX_ENHANCE_PDF_BYTES,
});

export const imageFileSchema = fileSchema({
  extensions: [".jpg", ".jpeg", ".png"],
  mimeTypes: ["image/jpeg", "image/png"],
  maxBytes: MAX_IMAGE_BYTES,
});

export const wordFileSchema = fileSchema({
  extensions: [".doc", ".docx"],
  mimeTypes: [
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  maxBytes: MAX_OFFICE_BYTES,
});

export const spreadsheetFileSchema = fileSchema({
  extensions: [".xls", ".xlsx", ".csv"],
  mimeTypes: [
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/csv",
    "application/csv",
  ],
  maxBytes: MAX_OFFICE_BYTES,
});

export const presentationFileSchema = fileSchema({
  extensions: [".ppt", ".pptx"],
  mimeTypes: [
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  maxBytes: MAX_OFFICE_BYTES,
});

export const pdfFileInputSchema = z.object({ file: pdfFileSchema }).strict();
export const enhancePdfInputSchema = z.object({ file: enhancePdfFileSchema }).strict();
export const imageEnhanceInputSchema = z.object({ file: imageFileSchema }).strict();
export const wordToPdfInputSchema = z.object({ file: wordFileSchema }).strict();
export const excelToPdfInputSchema = z.object({ file: spreadsheetFileSchema }).strict();
export const pptToPdfInputSchema = z.object({ file: presentationFileSchema }).strict();

export const mergePdfInputSchema = z
  .object({
    files: filesSchema(
      { extensions: [".pdf"], mimeTypes: ["application/pdf"], maxBytes: MAX_PDF_BYTES },
      2,
      20
    ),
  })
  .strict();

export const imagesToPdfInputSchema = z
  .object({
    files: filesSchema(
      {
        extensions: [".jpg", ".jpeg", ".png"],
        mimeTypes: ["image/jpeg", "image/png"],
        maxBytes: MAX_IMAGE_BYTES,
      },
      1,
      100
    ),
  })
  .strict();

export const watermarkInputSchema = z
  .object({
    file: pdfFileSchema,
    text: z.string().min(1).max(120).regex(/^[A-Za-z0-9 .,'":;!?()[\]_\-/#@&+]+$/),
  })
  .strict();

export const passwordPdfInputSchema = z
  .object({
    file: pdfFileSchema,
    password: z.string().min(1).max(128),
  })
  .strict();

export const pageRangePdfInputSchema = z
  .object({
    file: pdfFileSchema,
    pages: pageSelectionSchema,
  })
  .strict();

export const rotatePdfInputSchema = z
  .object({
    file: pdfFileSchema,
    rotation: z.enum(["90", "180", "270"]),
    pages: pageSelectionSchema.optional(),
  })
  .strict();

export const organizePdfInputSchema = z
  .object({
    file: pdfFileSchema,
    pageOrder: z.string().min(1).max(10_000).transform(parsePageOrder),
  })
  .strict();

export const pageNumbersInputSchema = z
  .object({
    file: pdfFileSchema,
    position: z
      .enum([
        "top-left",
        "top-center",
        "top-right",
        "bottom-left",
        "bottom-center",
        "bottom-right",
      ])
      .default("bottom-right"),
    format: z
      .string()
      .min(1)
      .max(30)
      .regex(/^[A-Za-z0-9 .:_\-/{}/]+$/)
      .refine((format) => format.includes("{n}")),
    startNum: positiveIntegerStringSchema.default("1"),
    fontSize: z.enum(["8", "9", "10", "11", "12", "14", "16", "18", "20", "24"]).default("12"),
    color: hexColorSchema.default("#000000"),
    pages: pageRangeSchema.default("all"),
  })
  .strict();
