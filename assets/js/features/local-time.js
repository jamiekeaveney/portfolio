document.addEventListener("DOMContentLoaded", () => {
  const time = document.querySelector("[data-local-time]");
  const locationLabel = document.querySelector("[data-local-date]");
  if (locationLabel) locationLabel.textContent = "Sligo, Ireland";
  if (!time) return;
  const timeZone = "Europe/Dublin";
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "shortOffset",
  });
  function update() {
    time.textContent = clock.format(new Date());
  }
  update();
  setInterval(update, 1000);
});
