import dotenv from 'dotenv';
dotenv.config();
export const config = {
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 1024) * 1024 * 1024,
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  roomTtlMs: Number(process.env.ROOM_TTL_MINUTES || 240) * 60 * 1000
};
