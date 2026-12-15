const API = "https://api.github.com";

// Every call runs on the shared GitHub connection; the token never leaves the server.
export async function githubJson(context, path, init = {}) {
  const { accessToken } = await context
    .getBase44()
    .asServiceRole.connectors.getConnection("github");

  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "MondayPilot",
      ...(init.headers ?? {}),
    },
  });

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw Object.assign(new Error(body?.message || `GitHub answered ${response.status}`), {
      status: response.status,
    });
  }
  return body;
}