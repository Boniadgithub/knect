import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import fs from "fs";
import path from "path";

function isS3Configured() {
  const { AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_BUCKET_NAME } = process.env;
  if (!AWS_ACCESS_KEY_ID || AWS_ACCESS_KEY_ID === "YOUR_KEY" || AWS_ACCESS_KEY_ID.trim() === "") return false;
  if (!AWS_SECRET_ACCESS_KEY || AWS_SECRET_ACCESS_KEY === "YOUR_SECRET" || AWS_SECRET_ACCESS_KEY.trim() === "") return false;
  if (!AWS_BUCKET_NAME || AWS_BUCKET_NAME.trim() === "") return false;
  return true;
}

function getS3Client() {
  const { AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, AWS_ENDPOINT_URL_S3 } = process.env;
  if (!isS3Configured()) {
    return null;
  }
  return new S3Client({
    region: AWS_REGION && AWS_REGION !== "auto" ? AWS_REGION : "us-east-1",
    endpoint: AWS_ENDPOINT_URL_S3,
    credentials: {
      accessKeyId: AWS_ACCESS_KEY_ID!,
      secretAccessKey: AWS_SECRET_ACCESS_KEY!,
    },
    forcePathStyle: true,
  });
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "No file uploaded or invalid file type" },
        { status: 400 }
      );
    }
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Clean fileName to avoid any path traversal or weird characters
    const safeName = ((file as any).name || "upload").replace(/[^a-zA-Z0-9.-]/g, "_");
    const fileName = `${Date.now()}-${safeName}`;

    // Fallback to local storage if S3 is not configured
    if (!isS3Configured()) {
      console.log("S3 credentials not configured or using placeholders. Saving file locally to public/uploads.");
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const filePath = path.join(uploadDir, fileName);
      fs.writeFileSync(filePath, buffer);
      const url = `/uploads/${fileName}`;
      return NextResponse.json({ url });
    }

    const bucket = process.env.AWS_BUCKET_NAME || "knect";
    const s3Client = getS3Client();
    if (!s3Client) {
      return NextResponse.json({ error: "S3 Client initialization failed" }, { status: 500 });
    }
    await s3Client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: fileName,
        Body: buffer,
        ContentType: (file as any).type || "application/octet-stream",
        ACL: "public-read",
      })
    );
    const endpointEnv = process.env.AWS_ENDPOINT_URL_S3 || "";
    let url = "";
    try {
      const endpointUrl = new URL(endpointEnv);
      const host = endpointUrl.hostname.toLowerCase();
      const proto = endpointUrl.protocol || "https:";
      if (host === "t3.storage.dev" || host.endsWith(".fly.storage.tigris.dev")) {
        url = `${proto}//${bucket}.${host}/${fileName}`;
      } else if (host.startsWith(`${bucket}.`)) {
        url = `${proto}//${host}/${fileName}`;
      } else {
        url = `${endpointUrl.origin}/${bucket}/${fileName}`;
      }
    } catch {
      // Prefer virtual-hosted for Tigris even on parse failure
      if (/t3\.storage\.dev/i.test(endpointEnv)) {
        url = `https://${bucket}.t3.storage.dev/${fileName}`;
      } else {
        url = `${endpointEnv.replace(/\/$/, "")}/${bucket}/${fileName}`;
      }
    }
    return NextResponse.json({ url });
  } catch (error: any) {
    console.error("S3 upload error:", error);
    console.error("Env:", {
      AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID || "",
      AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY || "",
      AWS_ENDPOINT_URL_S3: process.env.AWS_ENDPOINT_URL_S3 || "",
      AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME || "",
      AWS_REGION: process.env.AWS_REGION || "auto",
    });
    return NextResponse.json(
      { error: "Failed to upload file", details: error?.message },
      { status: 500 }
    );
  }
}

