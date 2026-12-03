process.env["NODE_ENV"] ||= "production";
process.env["PORT"] ||= "3000";
process.env["HOST"] ||= "0.0.0.0";

await import("../.output/server/index.mjs");
