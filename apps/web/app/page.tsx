import Image from 'next/image';
import { Counters } from '@/components/counters';
import { DetailList } from '@/components/detail-list';
import { Tenure } from '@/components/tenure';
import { fetchGithubProfile, profileEndpoint } from '@/lib/github-profile';

/** "https://danielbanariba.dev" reads better as "danielbanariba.dev". */
const stripProtocol = (url: string): string =>
  url.replace(/^https?:\/\//, '').replace(/\/$/, '');

const asUrl = (value: string): string =>
  value.startsWith('http') ? value : `https://${value}`;

export default async function ProfilePage() {
  const profile = await fetchGithubProfile();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-12 sm:py-20 xl:max-w-3xl">
      <article className="overflow-hidden rounded-xl border border-rule bg-panel/70 shadow-2xl shadow-black/40 backdrop-blur-sm">
        <header className="rise flex flex-col gap-5 px-6 py-8 sm:flex-row sm:items-center sm:gap-6 sm:px-8 xl:gap-8 xl:px-10 xl:py-10">
          <Image
            src={profile.avatarUrl}
            alt=""
            width={112}
            height={112}
            priority
            className="size-20 shrink-0 rounded-full ring-1 ring-rule sm:size-22 xl:size-26"
          />

          <div className="min-w-0">
            <h1 className="font-display text-2xl font-medium leading-tight tracking-tight text-text sm:text-3xl xl:text-4xl">
              {profile.name ?? profile.username}
            </h1>

            <a
              href={profile.profileUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-1 inline-block text-sm text-muted transition-colors hover:text-amber xl:text-base"
            >
              @{profile.username}
            </a>

            {profile.bio && (
              <p className="mt-3 text-sm leading-relaxed text-text/80 xl:text-base">
                {profile.bio}
              </p>
            )}
          </div>
        </header>

        <div className="border-t border-rule">
          <Tenure createdAt={profile.createdAt} />
        </div>

        <Counters
          counters={[
            { label: 'repositories', value: profile.publicRepos },
            { label: 'followers', value: profile.followers },
            { label: 'following', value: profile.following },
            { label: 'gists', value: profile.publicGists },
          ]}
        />

        <DetailList
          details={[
            { label: 'location', value: profile.location },
            { label: 'company', value: profile.company },
            {
              label: 'website',
              value: profile.blog ? stripProtocol(profile.blog) : null,
              href: profile.blog ? asUrl(profile.blog) : undefined,
            },
            {
              label: 'x',
              value: profile.twitterUsername
                ? `@${profile.twitterUsername}`
                : null,
              href: profile.twitterUsername
                ? `https://x.com/${profile.twitterUsername}`
                : undefined,
            },
          ]}
        />
      </article>

      {/* The data's origin, stated plainly: this page reads our own API. */}
      <p
        className="rise mt-5 text-center text-[0.6875rem] tracking-wide text-muted"
        style={{ animationDelay: '360ms' }}
      >
        served by <span className="text-text/70">GET {profileEndpoint()}</span>
      </p>
    </main>
  );
}
