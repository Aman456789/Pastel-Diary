import { spawnSync } from "node:child_process";

// A launch error, timeout or nonzero exit must stop the calling pipeline.
export function gate(name, bin, args, options, record) {
  const result = spawnSync(bin, args, { windowsHide: true, ...options });
  record({ name, status: result.status });
  if (result.error || result.status !== 0)
    throw Error("Local verification stopped at " + name);
}
