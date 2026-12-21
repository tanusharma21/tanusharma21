
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const config = JSON.parse(
  fs.readFileSync("profile/config.json", "utf8")
);

const OUT = "profile/cards";
fs.mkdirSync(OUT, { recursive: true });

const themes = {
  light: {
    bg: "#FFF5F9",
    panel: "#FFFFFF",
    text: "#512D43",
    muted: "#936B82",
    pink: "#EF93C4",
    soft: "#F8BBD0",
    bright: "#FF69B4",
    accent: "#EF93C4",
    border: "#EBC5D9"
  },
  dark: {
    bg: "#140A12",
    panel: "#241321",
    text: "#FFEAF5",
    muted: "#C49AAF",
    pink: "#EF93C4",
    soft: "#F8BBD0",
    bright: "#FF69B4",
    accent: "#EF93C4",
    border: "#573047"
  }
};

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;"
  })[c]);
}

function start(height, t) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg"
       width="900" height="${height}"
       viewBox="0 0 900 ${height}">
    <style>
      text {
        font-family: 'JetBrains Mono', 'Courier New', monospace;
      }
      .pixel {
        animation: glow 3s ease-in-out infinite alternate;
      }
      .appear {
        animation: appear 1s ease-out both;
      }
      @keyframes glow {
        from { opacity: .65; }
        to { opacity: 1; }
      }
      @keyframes appear {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @media (prefers-reduced-motion: reduce) {
        * { animation: none !important; }
      }
    </style>
    <rect width="900" height="${height}" fill="${t.bg}"/>
  `;
}

function panel(y, height, t) {
  return `
    <rect x="18" y="${y}" width="864" height="${height}"
      fill="${t.panel}" stroke="${t.border}" stroke-width="2"/>
  `;
}

function label(value, x, y, t, size = 16, color = t.text) {
  return `
    <text x="${x}" y="${y}" font-size="${size}"
      fill="${color}">${esc(value)}</text>
  `;
}

function heading(value, y, t) {
  return `
    ${label("■ " + value, 35, y, t, 19, t.bright)}
    ${label("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━", 35, y + 18, t, 11, t.border)}
  `;
}

function pixelGrid(x, y, cols, rows, cell, gap, t, seed = 1) {
  let result = "";

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = (r * 13 + c * 7 + seed * 11) % 9;

      if (n < 5) continue;

      const color = n < 7 ? t.pink : t.bright;

      result += `
        <rect class="pixel"
          x="${x + c * (cell + gap)}"
          y="${y + r * (cell + gap)}"
          width="${cell}" height="${cell}"
          fill="${color}"/>
      `;
    }
  }

  return result;
}

async function getAvatarPixels() {
  const avatarPath = config.avatar || "profile/avatar.webp";

  if (!fs.existsSync(avatarPath)) {
    console.log("Avatar not found. Using a pink pixel placeholder.");
    return null;
  }

  const { data, info } = await sharp(avatarPath)
    .resize(40, 40, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return {
    data,
    width: info.width,
    height: info.height
  };
}

function avatarGrid(pixels, x, y, size) {
  const step = size / 40;
  let result = "";

  if (!pixels) {
    return `
      <rect x="${x}" y="${y}" width="${size}" height="${size}"
        fill="#EF93C4"/>
      <text x="${x + size / 2}" y="${y + size / 2 + 15}"
        text-anchor="middle" font-size="55" fill="#FFFFFF">T</text>
    `;
  }

  for (let row = 0; row < 40; row++) {
    for (let col = 0; col < 40; col++) {
      const i = (row * 40 + col) * 3;

      const color = `rgb(
        ${pixels.data[i]},
        ${pixels.data[i + 1]},
        ${pixels.data[i + 2]}
      )`;

      result += `
        <rect x="${x + col * step}"
          y="${y + row * step}"
          width="${step + 0.1}"
          height="${step + 0.1}"
          fill="${color}"/>
      `;
    }
  }

  return result;
}

function getGithubData() {
  const file = "profile/data/github.json";

  if (!fs.existsSync(file)) return null;

  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function getContributionDays(data) {
  return data?.contributionsCollection?.contributionCalendar
    ?.weeks?.flatMap(week => week.contributionDays) || [];
}

function calculateStreak(days) {
  let longest = 0;
  let current = 0;

  for (const day of days) {
    if (day.contributionCount > 0) {
      current++;
      longest = Math.max(longest, current);
    } else {
      current = 0;
    }
  }

  return { longest, current };
}

// HEADER

function makeHeader(t, pixels) {
  return start(270, t) + `
    ${panel(14, 242, t)}
    <g class="appear">
      ${avatarGrid(pixels, 42, 42, 180)}
      ${label("HELLO, WORLD!", 260, 70, t, 18, t.bright)}
      ${label("Hey there,", 260, 119, t, 24)}
      ${label("I'm " + config.name + "!", 260, 165, t, 38, t.bright)}
      ${label(config.tagline, 260, 202, t, 15, t.muted)}
      ${label("MCA  |  TECHNOLOGY  |  CREATIVE THINKING", 260, 232, t, 12)}
      ${pixelGrid(730, 40, 20, 20, 5, 3, t, 4)}
    </g>
  </svg>`;
}

// ABOUT ME

function makeAbout(t) {
  const items = config.about || [];
  const height = 170 + items.length * 58;

  let s = start(height, t) + panel(14, height - 28, t);

  s += heading("ABOUT.ME  /  GIT LOG", 52, t);

  s += label(
    '$ git log --author="' + config.name + '"',
    38, 91, t, 13, t.bright
  );

  const firstY = 132;
  const spacing = 58;

  if (items.length > 1) {
    const lastY = firstY + (items.length - 1) * spacing;

    s += `
      <line x1="48" y1="${firstY}"
        x2="48" y2="${lastY}"
        stroke="${t.secondary || t.soft}"
        stroke-width="3" opacity="0.8"/>
    `;
  }

  items.forEach((item, i) => {
    const y = firstY + i * spacing;

    s += `
      <circle cx="48" cy="${y}" r="6" fill="${t.bright}"/>
      <circle cx="48" cy="${y}" r="10"
        fill="none" stroke="${t.accent}"
        stroke-width="1" opacity="0.5"/>
    `;

    s += label(
      `commit ${String(i + 1).padStart(4, "0")}  /  ${config.name}`,
      70, y + 4, t, 12, t.bright
    );

    s += label(
      "> " + item,
      70, y + 27, t, 13
    );
  });

  s += label(
    `location: ${config.location || "India"}  •  status: learning & building`,
    38, height - 30, t, 12, t.muted
  );

  return s + "</svg>";
}

// TECH STACK

function makeStack(t) {
  const stack = config.stack || [];
  const cols = 3;
  const cardWidth = 190;
  const cardHeight = 66;
  const gapX = 18;
  const gapY = 16;
  const rows = Math.ceil(stack.length / cols);
  const height = 105 + rows * (cardHeight + gapY);

  let s = start(height, t) + panel(14, height - 28, t);
  s += heading("TECH_STACK  /  INSTALLED", 55, t);

  stack.forEach((item, i) => {
    const x = 35 + (i % cols) * (cardWidth + gapX);
    const y = 85 + Math.floor(i / cols) * (cardHeight + gapY);

    s += `
      <rect x="${x}" y="${y}" width="${cardWidth}" height="${cardHeight}"
        rx="5" fill="${t.bg}" stroke="${t.border}" stroke-width="1.5"/>

      <rect x="${x + 9}" y="${y + 10}" width="8" height="8"
        fill="${t.bright}"/>
      <rect x="${x + 19}" y="${y + 10}" width="8" height="8"
        fill="${t.secondary || t.soft}"/>
      <rect x="${x + 9}" y="${y + 20}" width="8" height="8"
        fill="${t.soft}"/>
    `;

    s += label(item, x + 38, y + 39, t, 14, t.text);

    s += pixelGrid(
      x + 157, y + 12, 4, 4, 5, 2, t, i + 1
    );
  });

  return s + "</svg>";
}

// GITHUB STATS

function makeStats(t, data) {
  const calendar = data?.contributionsCollection?.contributionCalendar;
  const total = calendar?.totalContributions;
  const repos = data?.repositories?.totalCount;
  const days = getContributionDays(data);
  const streak = calculateStreak(days);

  const height = 280;
  let s = start(height, t) + panel(14, height - 28, t);

  s += heading("GITHUB_STATS  /  BLOCK TOWERS", 55, t);

  const stats = [
    { title: "CONTRIBUTIONS", value: total ?? "—", bars: 8 },
    { title: "PUBLIC REPOSITORIES", value: repos ?? "—", bars: 6 },
    {
      title: "LONGEST STREAK",
      value: days.length ? `${streak.longest} DAYS` : "—",
      bars: 7
    }
  ];

  stats.forEach((item, i) => {
    const x = 38 + i * 280;
    const y = 85;

    s += `
      <rect x="${x}" y="${y}" width="245" height="155"
        rx="5" fill="${t.bg}" stroke="${t.border}" stroke-width="1.5"/>
      <rect x="${x + 12}" y="${y + 12}" width="9" height="9"
        fill="${t.bright}"/>
    `;

    s += label(item.title, x + 29, y + 23, t, 11, t.muted);
    s += label(String(item.value), x + 15, y + 65, t, 27, t.bright);

    for (let j = 0; j < item.bars; j++) {
      const barHeight = 15 + ((i * 11 + j * 13) % 5) * 9;
      const bx = x + 15 + j * 27;
      const by = y + 130 - barHeight;

      s += `
        <rect x="${bx}" y="${by}" width="18"
          height="${barHeight}"
          fill="${j % 2 ? t.soft : t.bright}"/>
      `;
    }
  });

  if (!data) {
    s += label(
      "LIVE DATA NOT CONNECTED",
      42, 255, t, 11, t.muted
    );
  }

  return s + "</svg>";
}

// PROGRAMMING LANGUAGES

function makeLanguages(t, data) {
  const repos = data?.repositories?.nodes || [];
  const counts = {};

  repos.forEach(repo => {
    const language = repo.primaryLanguage?.name;

    if (language) {
      counts[language] = (counts[language] || 0) + 1;
    }
  });

  const languages = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const total = Object.values(counts).reduce(
    (sum, count) => sum + count, 0
  );

  const height = 260;

  let s = start(height, t) + panel(14, height - 28, t);
  s += heading("LANGUAGES  /  PIXEL GRID", 55, t);

  const colors = [
    t.bright,
    t.pink,
    t.soft,
    t.muted,
    t.border
  ];

  if (!languages.length) {
    s += label(
      "Connect GitHub data to display your languages.",
      42, 115, t, 14, t.muted
    );

    s += pixelGrid(42, 145, 10, 10, 10, 3, t, 5);
  } else {
    const squares = [];

    languages.forEach(([name, count], index) => {
      const percentage = count / total;
      const amount = Math.round(percentage * 100);

      for (let j = 0; j < amount; j++) {
        squares.push({
          name,
          color: colors[index]
        });
      }
    });

    for (let i = 0; i < 100; i++) {
      const item = squares[i] || { color: t.border };

      const col = i % 10;
      const row = Math.floor(i / 10);

      s += `
        <rect x="${42 + col * 17}"
          y="${95 + row * 17}"
          width="13" height="13"
          fill="${item.color}"/>
      `;
    }

    languages.forEach(([name, count], index) => {
      const y = 112 + index * 28;
      const percentage = ((count / total) * 100).toFixed(1);

      s += `
        <rect x="260" y="${y - 11}"
          width="12" height="12"
          fill="${colors[index]}"/>
      `;

      s += label(name, 284, y, t, 13);

      s += label(
        `${percentage}%  /  ${count} repos`,
        510, y, t, 12, t.muted
      );
    });
  }

  return s + "</svg>";
}

// CONTRIBUTION CALENDAR

function makeStreak(t, data) {
  const days = getContributionDays(data);
  const height = 245;

  let s = start(height, t) + panel(14, height - 28, t);
  s += heading("CONTRIBUTION_CALENDAR  /  STREAK", 55, t);

  if (!days.length) {
    s += label(
      "Contribution calendar will appear when GitHub data is connected.",
      42, 112, t, 14, t.muted
    );

    s += pixelGrid(42, 140, 52, 5, 9, 3, t, 7);
  } else {
    const recent = days.slice(-260);

    recent.forEach((day, i) => {
      const col = Math.floor(i / 7);
      const row = i % 7;
      const count = day.contributionCount;

      const color = count === 0 ? t.bg :
        count < 3 ? t.soft :
        count < 6 ? t.pink : t.bright;

      s += `
        <rect x="${42 + col * 12}" y="${91 + row * 16}"
          width="9" height="12" fill="${color}"/>
      `;
    });

    const streak = calculateStreak(days);

    s += label(
      `Longest active streak: ${streak.longest} days`,
      42, 220, t, 13, t.bright
    );
  }

  return s + "</svg>";
}

// PROJECTS

function makeProjects(t) {
  const projects = config.projects || [];
  const height = 100 + projects.length * 85;

  let s = start(height, t) + panel(14, height - 28, t);
  s += heading("PROJECTS  /  BUILD LOG", 55, t);

  projects.forEach((project, i) => {
    const y = 80 + i * 85;

    s += `
      <rect x="38" y="${y}" width="824" height="68"
        fill="${t.bg}" stroke="${t.border}" stroke-width="2"/>
      <rect x="38" y="${y}" width="9" height="68"
        fill="${t.pink}"/>
    `;

    s += label(
      `${String(i + 1).padStart(2, "0")}  ${project.name}`,
      62, y + 27, t, 16, t.bright
    );

    s += label(
      project.description || "",
      62, y + 49, t, 12, t.muted
    );

    s += pixelGrid(790, y + 12, 8, 6, 5, 2, t, i + 1);
  });

  return s + "</svg>";
}

// SOCIAL LINKS

function makeLinks(t) {
  const links = config.links || [];
  const height = 150;

  let s = start(height, t) + panel(14, height - 28, t);
  s += heading("CONNECT  /  SOCIAL_LINKS", 55, t);

  links.forEach((link, i) => {
    const x = 42 + i * 280;

    s += `
      <rect x="${x}" y="85" width="240" height="42"
        fill="${t.bg}" stroke="${t.border}" stroke-width="2"/>
    `;

    s += label("> " + link.name, x + 14, 112, t, 15, t.bright);
  });

  return s + "</svg>";
}

// FOOTER

function makeFooter(t) {
  return start(125, t) + `
    ${panel(14, 97, t)}
    ${label("TANU@GITHUB:~$ keep_learning", 38, 55, t, 17, t.bright)}
    ${label("[████████████████░░░░]  BUILDING EVERY DAY", 38, 88, t, 14)}
    ${pixelGrid(750, 37, 20, 9, 4, 3, t, 9)}
  </svg>`;
}

// README GENERATOR

function makeReadme() {
  const sections = [
    ["header", "Pixel-art profile header"],
    ["about", "About me"],
    ["stack", "Technology stack"],
    ["stats", "GitHub statistics"],
    ["languages", "Programming languages"],
    ["streak", "Contribution calendar"],
    ["projects", "Featured projects"],
    ["links", "Social links"],
    ["footer", "Terminal footer"]
  ];

  let readme = "<!-- Generated by profile/render.mjs -->\n\n";

  for (const [file, alt] of sections) {
    readme += `
<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="profile/cards/${file}-dark.svg">
  <img src="profile/cards/${file}-light.svg"
    alt="${alt}" width="100%">
</picture>

`;
  }

  readme += "\n## Featured project links\n\n";

  for (const project of config.projects || []) {
    if (project.url && project.url !== "--") {
      readme += `- [${project.name}](${project.url})\n`;
    } else {
      readme += `- ${project.name} — link coming soon\n`;
    }
  }

  return readme;
}

// GENERATE ALL CARDS

const pixels = await getAvatarPixels();
const data = getGithubData();

const builders = {
  header: t => makeHeader(t, pixels),
  about: t => makeAbout(t),
  stack: t => makeStack(t),
  stats: t => makeStats(t, data),
  languages: t => makeLanguages(t, data),
  streak: t => makeStreak(t, data),
  projects: t => makeProjects(t),
  links: t => makeLinks(t),
  footer: t => makeFooter(t)
};

for (const [mode, theme] of Object.entries(themes)) {
  for (const [name, build] of Object.entries(builders)) {
    fs.writeFileSync(
      path.join(OUT, `${name}-${mode}.svg`),
      build(theme)
    );
  }
}

fs.writeFileSync("README.md", makeReadme());

console.log("Pixel-square profile cards generated successfully!");
console.log("Light and dark themes created.");
console.log("README.md updated.");
