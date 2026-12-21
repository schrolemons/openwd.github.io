/* global Pace */

if (window.Pace) Pace.options.restartOnPushState = false;

document.addEventListener('pjax:send', () => {
  window.Pace?.restart();
});
