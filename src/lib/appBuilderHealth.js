import postRobot from "post-robot";

// Checks that a ShapeDiver App Builder iframe actually opened its model.
// App Builder doesn't tell the host page when a model fails to load (for
// example when it has run out of credits), so we keep asking it for the
// model's "AppBuilder" output, which only exists once the model is running.

const OUTPUT = "AppBuilder";
const CHECK_EVERY_MSEC = 1000;
// A model that is still opening also answers "no" for a few seconds, so only
// switch once it has kept answering "no" for this long
const SWITCH_AFTER_NO_MSEC = 8000;
// If it never answers at all, give up after this long
const GIVE_UP_MSEC = 45000;

export const watchAppBuilderHealth = (iframe, { onHealthy, onFailed }) => {
  const win = iframe.contentWindow;
  const domain = new URL(iframe.src).origin;
  let done = false;
  let timer;
  let deadline;
  let firstNoAt = null;
  // While App Builder is starting up it answers "No handler found". If that's
  // all it ever says, it's a version that can't answer, and we never switch.
  let onlyNoHandler = true;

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
        onlyNoHandler = false;
        if (data?.found) return finish(onHealthy);
        // The configurator answered "no": the model isn't running
        firstNoAt ??= Date.now();
        if (Date.now() - firstNoAt >= SWITCH_AFTER_NO_MSEC) finish(onFailed);
      })
      .catch((error) => {
        if (!/no handler/i.test(error?.message ?? "")) onlyNoHandler = false;
      });

  timer = setInterval(check, CHECK_EVERY_MSEC);
  deadline = setTimeout(() => finish(onlyNoHandler ? undefined : onFailed), GIVE_UP_MSEC);
  check();

  return () => finish();
};
