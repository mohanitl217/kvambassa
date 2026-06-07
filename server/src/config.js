import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  admin: {
    name: process.env.ADMIN_NAME || 'Administrator',
    email: process.env.ADMIN_EMAIL || 'admin@kvambassa.local',
    password: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
  },

  drive: {
    rootFolderId: process.env.DRIVE_ROOT_FOLDER_ID || '',
    keyFile: path.resolve(
      __dirname,
      '..',
      process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE || './service-account.json'
    ),
    isSharedDrive: String(process.env.DRIVE_IS_SHARED_DRIVE || 'false') === 'true',
  },

  // Absolute path to the SQLite database file
  dbFile: path.resolve(__dirname, '..', 'data', 'kvambassa.sqlite'),
};

export const isDriveConfigured = () => Boolean(config.drive.rootFolderId);
