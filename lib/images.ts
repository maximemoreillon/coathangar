"use server";

import { db } from "@/db";
import { S3_BUCKET, s3Client } from "./s3";
import { garmentsTable, outfitsTable } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { stream2Buffer } from "./utils";
import sharp from "sharp";
import { thumbnailFilename, thumbnailSmFilename } from "./config";
import { getAuthenticatedUserId } from "./auth";

const MAX_SIZE = 10 * 1024 * 1024; // 10MB

async function uploadImage(image: File, prefix = uuid()) {
  if (!image.type.startsWith("image/"))
    throw new Error(`Invalid file type "${image.type}". Only images are allowed`);

  if (image.size > MAX_SIZE)
    throw new Error("File too large. Maximum size is 10MB");

  // Timestamp prefix: a new upload always gets a new name, so image URLs change
  const safeName = `${Date.now()}_${image.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const key = `${prefix}/${safeName}`;

  const buffer = await image.arrayBuffer();

  await s3Client.putObject(S3_BUCKET, key, Buffer.from(buffer));
  return { key, safeName };
}

async function generateThumbnail(prefix: string, image: string, small = false) {
  const originalImageKey = `${prefix}/${image}`;

  const originalImageStream = await s3Client.getObject(
    S3_BUCKET,
    originalImageKey
  );

  const originalImageBuffer = await stream2Buffer(originalImageStream);

  const filename = small ? thumbnailSmFilename : thumbnailFilename;
  const thumbnailKey = `${prefix}/${filename}`;
  const size = small ? 400 : 800;

  const thumbnailBuffer = await sharp(originalImageBuffer, {
    failOnError: true,
  })
    .rotate()
    .resize({
      width: size,
      height: size,
      fit: sharp.fit.inside,
      withoutEnlargement: true,
    })
    .toFormat("png")
    .withMetadata()
    .toBuffer();

  await s3Client.putObject(S3_BUCKET, thumbnailKey, thumbnailBuffer);

  return thumbnailKey;
}

async function uploadEntityImage(
  table: typeof garmentsTable | typeof outfitsTable,
  entity: "garments" | "outfits",
  id: number,
  image: File
) {
  const t = table as typeof garmentsTable;
  const user_id = await getAuthenticatedUserId();
  const [owned] = await db
    .select({ id: t.id })
    .from(t)
    .where(and(eq(t.id, id), eq(t.user_id, user_id)));
  if (!owned) throw new Error(`${entity} not found`);

  const prefix = `${entity}/${id}`;
  const { safeName } = await uploadImage(image, prefix);
  await generateThumbnail(prefix, safeName);
  await generateThumbnail(prefix, safeName, true);

  const [result] = await db
    .update(table as typeof garmentsTable)
    .set({ image: safeName })
    .where(and(eq(t.id, id), eq(t.user_id, user_id)))
    .returning();

  return result;
}

export async function uploadGarmentImage(id: number, image: File) {
  return uploadEntityImage(garmentsTable, "garments", id, image);
}

export async function uploadOutfitImage(id: number, image: File) {
  return uploadEntityImage(outfitsTable, "outfits", id, image);
}

async function generateEntityThumbnail(
  table: typeof garmentsTable | typeof outfitsTable,
  entity: "garments" | "outfits",
  id: number,
  small = false
) {
  const prefix = `${entity}/${id}`;

  const [item] = await db
    .select()
    .from(table as typeof garmentsTable)
    .where(eq((table as typeof garmentsTable).id, id));

  if (!item) throw new Error(`${entity} not found`);
  if (!item.image) throw new Error(`${entity} does not have an image`);

  return generateThumbnail(prefix, item.image, small);
}

export async function generateGarmentThumbnail(id: number, small = false) {
  return generateEntityThumbnail(garmentsTable, "garments", id, small);
}

export async function generateOutfitThumbnail(id: number, small = false) {
  return generateEntityThumbnail(outfitsTable, "outfits", id, small);
}
