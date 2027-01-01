import { spawn } from "node:child_process";

export function openDemo(url) {
  if (process.env.TRADEFOLD_NO_OPEN === "1") return;
  const [program, ...args] =
    process.platform === "win32"
      ? ["rundll32.exe", "url.dll,FileProtocolHandler", url]
      : [process.platform === "darwin" ? "open" : "xdg-open", url];
  const child = spawn(program, args, { stdio: "ignore", windowsHide: true });
  const fallback = () => console.warn("Open the demo manually at " + url);
  child.on("error", fallback);
  child.on("exit", (code) => {
    if (code) fallback();
  });
  child.unref();
}
