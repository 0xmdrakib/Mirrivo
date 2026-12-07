export const brandName = "Mirrivo";
export const brandIcon = "/mirrivo-mark.png";
export const siteDescription = "Mirror clicks, typing, scrolling, and navigation from one Chrome profile to up to 24 others in real time on Windows.";
export const repositoryUrl = "https://github.com/0xmdrakib/Mirrivo";
export const releaseUrl = `${repositoryUrl}/releases/latest`;

export function currentGitHubUrl(value: string) {
  const url = new URL(value);
  if (url.origin === "https://github.com") {
    url.pathname = url.pathname.replace(/^\/0xmdrakib\/ChromeMirror(?=\/|$)/i, "/0xmdrakib/Mirrivo");
  }
  return url.toString();
}

export const planPrices = { annual: 2000, lifetime: 3000 } as const;
