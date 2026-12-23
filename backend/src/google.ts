import "dotenv/config";
import jwt from "jsonwebtoken";
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const CALLBACK_URL = `${process.env.APP_URL}/auth/google/callback`;

export function googleLoginUrl(state: string): string {
    const params = new URLSearchParams({
        client_id: CLIENT_ID!,
        redirect_uri: CALLBACK_URL,
        response_type: "code",
        scope: "openid email",
        state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}
type GoogleClaims = { sub: string; email?: string; email_verified?: boolean };

export async function getGoogleUser(code: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: CLIENT_ID!,
      client_secret: CLIENT_SECRET!,
      redirect_uri: CALLBACK_URL,
      grant_type: "authorization_code",
    }),
  });
  const data = await response.json();
  if (typeof data.id_token !== "string") return null;

  const claims = jwt.decode(data.id_token) as GoogleClaims | null;
  if (!claims) return null;
  return {
    id: claims.sub,
    email: claims.email && claims.email_verified ? claims.email.toLowerCase() : null,
  };
}