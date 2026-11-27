import postRobot from "post-robot";

// Checks that a ShapeDiver App Builder iframe actually opened its model.
// App Builder doesn't tell the host page when a model fails to load (for
// example when it has run out of credits), so we keep asking it for the
// model's "AppBuilder" output, which only exists once the model is running.

const OUTPUT = "AppBuilder";
const CHECK_EVERY_MSEC = 1000;
// A slow first load can take a while, so only give up after this long
const GIVE_UP_MSEC = 45000;

export const watchAppBuilderHealth = (iframe, { onHealthy, onFailed }) => {
  const win = iframe.contentWindow;
  const domain = new URL(iframe.src).origin;
  let done = false;
  let timer;
  let deadline;

  const finish = (callback) => {
    if (done) return;
    done = true;
    clearInterval(timer);
    clearTimeout(deadline);
    callback?.();
  };

  const check = () =>
    postRobot
      .send(win, "plugin:CONNECTOR_GET_OUTPUT", { output: OUTPUT }, { domain, timeout: CHECK_EVERY_MSEC })
      .then(({ data }) => {
        if (data?.found) finish(onHealthy);
      })
      .catch((error) => {
        // An App Builder version that can't answer this question: we can't
        // tell whether the model works, so never switch because of it
        if (/no handler/i.test(error?.message ?? "")) finish();
      });

  timer = setInterval(check, CHECK_EVERY_MSEC);
  deadline = setTimeout(() => finish(onFailed), GIVE_UP_MSEC);
  check();

  return () => finish();
};
