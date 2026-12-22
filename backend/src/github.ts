import "dotenv/config";

const CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const CALLBACK_URL = `${process.env.APP_URL}/auth/github/callback`;

export function githubLoginUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: CLIENT_ID!,
    redirect_uri: CALLBACK_URL,
    scope: "read:user user:email",
    state,
  });
  return `https://github.com/login/oauth/authorize?${params}`;
}
export async function exchangeCodeForToken(code: string): Promise<string | null> {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      code,
      redirect_uri: CALLBACK_URL,
    }),
  });
  const data = await response.json();
  return typeof data.access_token === "string" ? data.access_token : null;
}

export async function getGithubUser(accessToken: string) {
  const headers = { Authorization: `Bearer ${accessToken}`, "User-Agent": "YKtrade" };
  const profile = await (await fetch("https://api.github.com/user", { headers })).json();
  const emails = await (await fetch("https://api.github.com/user/emails", { headers })).json();
  const primary = Array.isArray(emails) ? emails.find((e) => e.primary && e.verified) : undefined;
  return { id: String(profile.id), email: primary ? String(primary.email).toLowerCase() : null };
}