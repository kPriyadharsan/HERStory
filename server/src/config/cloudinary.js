import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { ApiError } from '../utils/ApiError.js';
import { env } from './env.js';

export function configureCloudinary({
  cloudName = env.cloudinary.cloudName,
  apiKey = env.cloudinary.apiKey,
  apiSecret = env.cloudinary.apiSecret,
} = {}) {
  if (!cloudName || !apiKey || !apiSecret) {
    return false;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return true;
}

configureCloudinary();

export function isCloudinaryConfigured() {
  const cfg = cloudinary.config();
  return Boolean(cfg.cloud_name && cfg.api_key && cfg.api_secret);
}

export function getCloudinaryCredentials() {
  const cfg = cloudinary.config();
  return {
    cloudName: cfg.cloud_name || '',
    apiKey: cfg.api_key || '',
    apiSecret: cfg.api_secret || '',
  };
}

/**
 * Normalizes Cloudinary v2 SDK rejections (which may be plain objects
 * like `{ error: { message, http_code } }`, network errors, or Error instances)
 * into clean ApiError exceptions with actionable status codes.
 */
export function normalizeCloudinaryError(
  err,
  fallbackMessage = 'Cloudinary service operation failed.',
  fallbackCode = 'CLOUDINARY_ERROR'
) {
  if (err instanceof ApiError) {
    return err;
  }

  const rawMessage =
    err?.error?.message || err?.message || (typeof err === 'string' ? err : '');
  const httpCode = Number(err?.http_code || err?.error?.http_code || err?.statusCode || 0);
  const netCode = err?.code || err?.errno || '';

  if (
    ['ENOTFOUND', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EAI_AGAIN'].includes(netCode)
  ) {
    return new ApiError(
      503,
      'Unable to reach Cloudinary servers. Please check network connectivity and try again.',
      'CLOUDINARY_UNREACHABLE',
      { networkCode: netCode }
    );
  }

  if (httpCode === 401 || httpCode === 403) {
    return new ApiError(
      502,
      'Cloudinary API authentication failed. Verify server Cloudinary credentials.',
      'CLOUDINARY_AUTH_ERROR',
      { httpCode }
    );
  }

  if (httpCode === 420 || httpCode === 429) {
    return new ApiError(
      429,
      'Cloudinary rate limit or quota reached. Please wait briefly before retrying.',
      'CLOUDINARY_RATE_LIMIT',
      { httpCode }
    );
  }

  if (httpCode === 400 || httpCode === 404) {
    return new ApiError(
      httpCode === 404 ? 404 : 400,
      rawMessage || fallbackMessage,
      fallbackCode,
      { httpCode }
    );
  }

  return new ApiError(
    502,
    rawMessage || fallbackMessage,
    fallbackCode,
    httpCode ? { httpCode } : null
  );
}

export function signCloudinaryUpload(
  paramsToSign,
  apiSecret = getCloudinaryCredentials().apiSecret
) {
  if (!apiSecret) {
    throw new ApiError(
      503,
      'Cloudinary API secret is not configured on the server.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }
  if (!paramsToSign || typeof paramsToSign !== 'object') {
    throw new ApiError(400, 'Upload parameters to sign are required.', 'INVALID_UPLOAD_PARAMS');
  }

  try {
    return cloudinary.utils.api_sign_request(paramsToSign, apiSecret);
  } catch (err) {
    throw normalizeCloudinaryError(
      err,
      'Failed to generate Cloudinary upload signature.',
      'CLOUDINARY_SIGNATURE_FAILED'
    );
  }
}

export function verifyCloudinaryResponseSignature(
  { publicId, version, signature },
  apiSecret = getCloudinaryCredentials().apiSecret
) {
  const numericVersion = Number(version);
  if (
    !publicId ||
    !Number.isFinite(numericVersion) ||
    numericVersion <= 0 ||
    !signature ||
    !apiSecret
  ) {
    return false;
  }

  try {
    const expected = cloudinary.utils.api_sign_request(
      {
        public_id: String(publicId),
        version: String(Math.floor(numericVersion)),
      },
      apiSecret
    );

    const actualBuf = Buffer.from(String(signature), 'utf8');
    const expectedBuf = Buffer.from(String(expected), 'utf8');
    if (actualBuf.length !== expectedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

export async function destroyCloudinaryAsset(publicId, resourceType = 'image') {
  if (!publicId) return { result: 'not_found' };
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured on the server.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  const cloudResourceType = resourceType === 'audio' ? 'video' : resourceType;

  try {
    const response = await cloudinary.uploader.destroy(publicId, {
      resource_type: cloudResourceType,
      invalidate: true,
    });

    if (
      response &&
      response.result &&
      !['ok', 'not_found', 'not found'].includes(response.result)
    ) {
      throw new ApiError(
        502,
        `Cloudinary asset deletion returned unexpected result: ${response.result}.`,
        'CLOUDINARY_DESTROY_FAILED',
        { result: response.result }
      );
    }

    return response || { result: 'ok' };
  } catch (err) {
    throw normalizeCloudinaryError(
      err,
      'Failed to delete asset from Cloudinary.',
      'CLOUDINARY_DESTROY_FAILED'
    );
  }
}

export async function pingCloudinaryAccount() {
  if (!isCloudinaryConfigured()) {
    return {
      status: 'unconfigured',
      connected: false,
      message: 'Cloudinary environment variables are not configured.',
    };
  }

  try {
    const result = await cloudinary.api.ping();
    if (result?.status === 'ok') {
      return {
        status: 'connected',
        connected: true,
        message: 'Cloudinary API authenticated.',
      };
    }
    return {
      status: 'error',
      connected: false,
      message: `Unexpected Cloudinary ping status: ${result?.status || 'unknown'}.`,
    };
  } catch (err) {
    const normalized = normalizeCloudinaryError(
      err,
      'Cloudinary ping failed.',
      'CLOUDINARY_PING_FAILED'
    );
    const status =
      normalized.code === 'CLOUDINARY_AUTH_ERROR'
        ? 'auth_failed'
        : normalized.code === 'CLOUDINARY_UNREACHABLE'
          ? 'unreachable'
          : 'error';
    return {
      status,
      connected: false,
      code: normalized.code,
      message: normalized.message,
    };
  }
}

export async function fetchCloudinaryVideoResource(publicId) {
  if (!publicId) {
    throw new ApiError(400, 'Cloudinary publicId is required.', 'MISSING_PUBLIC_ID');
  }
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured on the server.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  try {
    return await cloudinary.api.resource(publicId, {
      resource_type: 'video',
    });
  } catch (err) {
    throw normalizeCloudinaryError(
      err,
      'Failed to verify uploaded video resource with Cloudinary API.',
      'CLOUDINARY_RESOURCE_VERIFY_FAILED'
    );
  }
}

export { cloudinary };
