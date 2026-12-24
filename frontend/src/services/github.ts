export interface GithubUser {
  login?: string;
  avatar_url?: string;
  name?: string;
}

export async function lookupGithubUser(
  username: string,
  signal?: AbortSignal
): Promise<GithubUser | null> {
  const response = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}`,
    { signal, headers: { Accept: "application/vnd.github+json" } }
  );
  if (!response.ok) return null;
  return (await response.json()) as GithubUser;
}
