export function loadConfig() {
  const clientId = process.env.DIGILOCKER_CLIENT_ID || '';
  const clientSecret = process.env.DIGILOCKER_CLIENT_SECRET || '';
  const redirectUri = process.env.DIGILOCKER_REDIRECT_URI || 'http://localhost:5173/auth/callback';
  const baseUrl = process.env.DIGILOCKER_BASE_URL || 'https://digilocker.meripehchaan.gov.in';
  const scope = process.env.DIGILOCKER_SCOPE || '';
  const sessionSecret = process.env.SESSION_SECRET || 'change_this_secret';
  const jwtSecret = process.env.JWT_SECRET || 'change_this_jwt_secret';
  const jwtAccessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || 'change_this_refresh_secret';
  const jwtRefreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

  const tokenApiVersion = process.env.DIGILOCKER_TOKEN_API_VERSION || '1';

  return {
    clientId,
    clientSecret,
    redirectUri,
    baseUrl,
    sessionSecret,
    jwtSecret,
    jwtAccessExpiresIn,
    jwtRefreshSecret,
    jwtRefreshExpiresIn,
    allowedOrigins,
    tokenApiVersion,
    scope
  };
}

