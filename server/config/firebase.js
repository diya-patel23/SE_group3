import admin from 'firebase-admin';
import { readFileSync } from 'fs';

// Initialize Firebase Admin SDK
// Place your service account key JSON file in the server root
// and set the FIREBASE_SERVICE_ACCOUNT_PATH env variable
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';

try {
  const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  console.log('Firebase Admin SDK initialized');
} catch (error) {
  console.warn('Firebase Admin SDK not initialized:', error.message);
  console.warn('Authentication features will not work until firebase-service-account.json is provided');
}

export default admin;
