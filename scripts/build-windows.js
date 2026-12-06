import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Arch, build, Platform } from "electron-builder";

const output = await mkdtemp(path.join(tmpdir(), "phone-repair-win-build-"));

try {
  const artifacts = await build({
    targets: Platform.WINDOWS.createTarget(["nsis"], Arch.x64),
    config: { directories: { output } },
  });
  const installer = artifacts.find((artifact) => path.extname(artifact) === ".exe");
  if (!installer) throw new Error("The Windows installer was not created");

  await mkdir("release", { recursive: true });
  const destination = path.join("release", path.basename(installer));
  await copyFile(installer, destination);
  console.log(`Windows x64 installer: ${destination}`);
} finally {
  await rm(output, { recursive: true, force: true });
}
