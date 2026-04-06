#!/usr/bin/env node

/**
 * Security Secret Generator
 * Generates cryptographically secure random secrets for JWT and API keys
 * Usage: node generate-secrets.js
 */

import crypto from 'crypto';

function generateSecureSecret(length = 64) {
  return crypto.randomBytes(length).toString('hex');
}

function generateJWTSecret() {
  // JWT secrets should be at least 32 bytes (256 bits)
  return generateSecureSecret(32);
}

function generateAPIKey() {
  // API keys should be 32 bytes
  return `api_${generateSecureSecret(32)}`;
}

function generateEncryptionKey() {
  // AES-256 requires exactly 32 bytes
  return generateSecureSecret(32);
}

console.log('\n🔐 FilmCraft Security Secret Generator\n');
console.log('======================================\n');

console.log('📝 JWT Secret (for environment variables):');
console.log(`   ${generateJWTSecret()}\n`);

console.log('🔑 API Key (for API authentication):');
console.log(`   ${generateAPIKey()}\n`);

console.log('🔐 Encryption Key (for sensitive data):');
console.log(`   ${generateEncryptionKey()}\n`);

console.log('📦 Complete .env.production snippet:');
console.log('======================================');
console.log(`JWT_SECRET=${generateJWTSecret()}`);
console.log(`API_KEY=${generateAPIKey()}`);
console.log(`ENCRYPTION_KEY=${generateEncryptionKey()}\n`);

console.log('⚠️  Instructions:');
console.log('1. Copy the secrets above');
console.log('2. Update your .env.production file');
console.log('3. Store secrets securely (AWS Secrets Manager, HashiCorp Vault, etc.)');
console.log('4. Never commit secrets to version control');
console.log('5. Rotate secrets regularly (every 90 days recommended)\n');
