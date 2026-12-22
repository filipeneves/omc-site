/**
 * The desktop apps and their installers. The app repository is private, so installers are
 * published as releases of this one. After uploading a new release, change its version here.
 */
const RELEASES = "https://github.com/filipeneves/omc-site/releases";

export interface Download {
  os: "Windows" | "macOS" | "Linux";
  label: string;
  detail: string;
  href: string;
  /** The usual choice for its system. */
  main?: boolean;
}

function installers(app: "studio" | "reader", name: string, version: string) {
  const tag = `${app}-v${version}`;
  // GitHub replaces the spaces in asset names with dots.
  const file = (rest: string) => `${RELEASES}/download/${tag}/${name.replaceAll(" ", ".")}${rest}`;
  const downloads: Download[] = [
    { os: "Windows", label: "Installer", detail: ".exe, 64-bit", href: file(`_${version}_x64-setup.exe`), main: true },
    { os: "Windows", label: "MSI package", detail: ".msi, 64-bit", href: file(`_${version}_x64_en-US.msi`) },
    { os: "macOS", label: "Apple Silicon", detail: ".dmg, M1 and later", href: file(`_${version}_aarch64.dmg`), main: true },
    { os: "macOS", label: "Intel", detail: ".dmg", href: file(`_${version}_x64.dmg`) },
    { os: "Linux", label: "AppImage", detail: ".AppImage, any distribution", href: file(`_${version}_amd64.AppImage`), main: true },
    { os: "Linux", label: "Debian, Ubuntu", detail: ".deb", href: file(`_${version}_amd64.deb`) },
    { os: "Linux", label: "Fedora, openSUSE", detail: ".rpm", href: file(`-${version}-1.x86_64.rpm`) },
  ];
  return { name, version, notes: `${RELEASES}/tag/${tag}`, downloads };
}

export const studio = installers("studio", "Open Manga Chapter Studio", "1.0.0");
export const reader = installers("reader", "OMC Reader", "1.0.0");
