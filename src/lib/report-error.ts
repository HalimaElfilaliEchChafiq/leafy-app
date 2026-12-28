type Reporter = (error: unknown) => void;
let reporter: Reporter = (error) => console.error(error);

/** Plug a service such as Sentry in here. Nothing leaves the browser by default. */
export const setErrorReporter = (next: Reporter) => {
  reporter = next;
};
export const reportError: Reporter = (error) => reporter(error);
