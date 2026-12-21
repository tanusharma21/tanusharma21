
import fs from "node:fs";
import path from "node:path";

const username = "tanusharma21";
const outputDir = "profile/data";

const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log("GITHUB_TOKEN not found. Using sample data for now.");
  process.exit(0);
}

const query = `
  query($login: String!) {
    user(login: $login) {
      name
      login
      repositories(privacy: PUBLIC, first: 100, orderBy: {field: UPDATED_AT, direction: DESC}) {
        totalCount
        nodes {
          name
          stargazerCount
          primaryLanguage {
            name
          }
        }
      }
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    query,
    variables: { login: username }
  })
});

if (!response.ok) {
  throw new Error(`GitHub API error: ${response.status}`);
}

const result = await response.json();

if (result.errors) {
  throw new Error(JSON.stringify(result.errors));
}

fs.mkdirSync(outputDir, { recursive: true });

fs.writeFileSync(
  path.join(outputDir, "github.json"),
  JSON.stringify(result.data.user, null, 2)
);

console.log("GitHub data fetched successfully!");
