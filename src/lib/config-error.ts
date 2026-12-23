/** A missing environment variable. Its message is safe to show to visitors. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}
