const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const DEFAULTS = {
  file: "bike_master.json",
  publicDir: "public",
  hostingPath: "bike_master.json",
  only: "hosting",
  project: process.env.FIREBASE_PROJECT_ID || "",
  dryRun: false,
  skipDeploy: false
};

function toCamelCase(key) {
  return key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}

function readArgs() {
  const args = { ...DEFAULTS };
  const rawArgs = process.argv.slice(2);
  const booleanArgs = new Set(["dry-run", "skip-deploy"]);

  for (let i = 0; i < rawArgs.length; i += 1) {
    const arg = rawArgs[i];
    const next = rawArgs[i + 1];

    if (!arg.startsWith("--")) {
      continue;
    }

    const key = arg.slice(2);
    const argName = toCamelCase(key);

    if (booleanArgs.has(key)) {
      args[argName] = true;
      continue;
    }

    if (!next || next.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }

    args[argName] = next;
    i += 1;
  }

  return args;
}

function assertSafeHostingPath(hostingPath) {
  if (path.isAbsolute(hostingPath)) {
    throw new Error("--hosting-path must be relative to the Hosting public directory.");
  }

  const parts = hostingPath.split(/[\\/]+/);
  if (parts.includes("..")) {
    throw new Error("--hosting-path cannot contain '..'.");
  }
}

function loadJson(filePath) {
  const resolvedPath = path.resolve(filePath);
  const fileText = fs.readFileSync(resolvedPath, "utf8");

  return {
    data: JSON.parse(fileText),
    resolvedPath
  };
}

function copyToHostingPublic({ file, publicDir, hostingPath }) {
  assertSafeHostingPath(hostingPath);

  const sourcePath = path.resolve(file);
  const publicPath = path.resolve(publicDir);
  const destinationPath = path.resolve(publicPath, hostingPath);
  const relativeDestination = path.relative(publicPath, destinationPath);

  if (relativeDestination.startsWith("..") || path.isAbsolute(relativeDestination)) {
    throw new Error("Resolved Hosting destination is outside the public directory.");
  }

  fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
  fs.copyFileSync(sourcePath, destinationPath);

  return {
    publicPath,
    destinationPath
  };
}

function deployToHosting({ only, project }) {
  const deployArgs = ["firebase", "deploy", "--only", only, "--non-interactive"];

  if (project) {
    deployArgs.push("--project", project);
  }

  const result = spawnSync("npx", deployArgs, {
    stdio: "inherit",
    shell: true // 🔥 VERY IMPORTANT for Windows
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`firebase deploy failed with exit code ${result.status}.`);
  }
}

function main() {
  const args = readArgs();
  const { data, resolvedPath } = loadJson(args.file);
  const { publicPath, destinationPath } = copyToHostingPublic(args);

  console.log(`Staged Hosting file: ${destinationPath}`);
  console.log(`Hosting public directory: ${publicPath}`);
  console.log(`Source file: ${resolvedPath}`);
  console.log(`Version: ${data.version || "not set"}`);

  if (args.dryRun || args.skipDeploy) {
    console.log("Deploy skipped.");
    return;
  }

  deployToHosting({
    only: args.only,
    project: args.project
  });
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
