export function readCliArgs(argv: string[] = process.argv.slice(2)): string[] {
  return argv.filter((token) => token !== "--");
}
