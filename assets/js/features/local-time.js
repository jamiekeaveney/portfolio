document.addEventListener("DOMContentLoaded", () => {
  const time = document.querySelector("[data-local-time]"),
    date = document.querySelector("[data-local-date]");
  if (!time || !date) return;
  const timeZone = "Europe/Dublin";
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "shortOffset",
  });
  const day = new Intl.DateTimeFormat("en-IE", {
    timeZone,
    day: "2-digit",
    month: "short",
  });
  function update() {
    const now = new Date();
    time.textContent = clock.format(now);
    date.textContent = day.format(now) + " · Sligo, Ireland";
  }
  update();
  setInterval(update, 1000);
});
