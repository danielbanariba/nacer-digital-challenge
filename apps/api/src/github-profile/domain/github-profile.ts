/**
 * The shape the rest of the application works with.
 *
 * Deliberately NOT the GitHub API payload: field names are ours, empty strings
 * are normalized to null, and provider-only noise (node_id, gravatar_id, the
 * dozen *_url fields) never crosses this boundary. Swapping GitHub for another
 * provider would change only the adapter that produces this type.
 */
export interface GithubProfile {
  readonly username: string;
  readonly name: string | null;
  readonly bio: string | null;
  readonly avatarUrl: string;
  readonly profileUrl: string;
  readonly company: string | null;
  readonly location: string | null;
  readonly blog: string | null;
  readonly twitterUsername: string | null;
  readonly publicRepos: number;
  readonly publicGists: number;
  readonly followers: number;
  readonly following: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}
