/** Refuses to run tests against anything that is not a *_test database. */
export function assertTestDatabase(url: string | undefined): void {
  if (!url || !/_test(\?.*)?$/.test(url)) {
    throw new Error(
      'Refusing to run: DATABASE_URL must point to a database ending in "_test".',
    );
  }
}
