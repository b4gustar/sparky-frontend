// Types for the few Node built-ins that server API routes use. The app itself runs in React Native,
// so the project doesn't include @types/node.

declare module "node:fs/promises" {
  export function appendFile(path: string, data: string, encoding: "utf8"): Promise<void>;
  export function mkdir(path: string, options: { recursive: boolean }): Promise<string | undefined>;
}

declare module "node:path" {
  const path: {
    join(...parts: string[]): string;
    dirname(file: string): string;
  };
  export default path;
}
