import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set; skipping GitHub data fetch.');
  process.exit(0);
}

const username = 'Dhyey-Ghoniya';
const query = `query($login:String!){user(login:$login){name login avatarUrl followers{totalCount} repositories(ownerAffiliations:OWNER,first:100,orderBy:{field:UPDATED_AT,direction:DESC}){totalCount nodes{name stargazerCount primaryLanguage{name color} languages(first:20, orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}} contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}} commitContributionsByRepository(maxRepositories:100){contributions{totalCount}} pullRequestContributions(first:1){totalCount} issueContributions(first:1){totalCount} startedAt contributions{totalCount}}}}`;
const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  body: JSON.stringify({ query, variables: { login: username } })
});
if (!response.ok) throw new Error(`GitHub GraphQL returned ${response.status}: ${await response.text()}`);
const payload = await response.json();
if (payload.errors?.length) throw new Error(payload.errors.map(e => e.message).join('; '));
const user = payload.data.user;
const calendar = user.contributionsCollection.contributionCalendar;
const contributionDays = calendar.weeks.flatMap(week => week.contributionDays);
let longest = { count: 0, start: '', end: '' }, run = { count: 0, start: '' };
for (const day of contributionDays) {
  if (day.contributionCount) {
    if (!run.count) run.start = day.date;
    run.count++;
    if (run.count > longest.count) longest = { count: run.count, start: run.start, end: day.date };
  } else run = { count: 0, start: '' };
}
let currentCount = 0;
const today = new Date().toISOString().slice(0, 10);
for (let i = contributionDays.length - 1; i >= 0; i--) {
  const day = contributionDays[i];
  if (day.date > today) continue;
  if (day.contributionCount) currentCount++;
  else if (day.date !== today) break;
  else if (i === 0 || contributionDays[i - 1].contributionCount === 0) break;
}
const result = {
  fetchedAt: new Date().toISOString(),
  profile: { name: user.name, login: user.login, avatarUrl: user.avatarUrl, followers: user.followers.totalCount },
  totals: {
    contributions: calendar.totalContributions,
    commits: user.contributionsCollection.commitContributionsByRepository.reduce((sum, r) => sum + r.contributions.totalCount, 0),
    pullRequests: user.contributionsCollection.pullRequestContributions.totalCount,
    issues: user.contributionsCollection.issueContributions.totalCount,
    stars: user.repositories.nodes.reduce((sum, r) => sum + r.stargazerCount, 0),
    repos: user.repositories.totalCount
  },
  calendar: contributionDays,
  streaks: { current: currentCount, longest: longest.count, longestStart: longest.start, longestEnd: longest.end },
  languages: Object.values(user.repositories.nodes.flatMap(r => r.languages.edges).reduce((acc, edge) => {
    acc[edge.node.name] ??= { name: edge.node.name, size: 0 };
    acc[edge.node.name].size += edge.size;
    return acc;
  }, {})).sort((a,b) => b.size-a.size),
  repositories: user.repositories.nodes.map(r => ({name:r.name, stars:r.stargazerCount, language:r.primaryLanguage?.name ?? null}))
};
const out = new URL('./data/github.json', import.meta.url);
const outPath = fileURLToPath(out);
await mkdir(dirname(outPath), { recursive: true });
await writeFile(outPath, JSON.stringify(result, null, 2) + '\n');
console.log(`Saved public GitHub data for ${username}.`);
