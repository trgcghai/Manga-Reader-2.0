const get = (id) => document.getElementById(id);

let running = false;

async function checkHealth() {
  if (running) return;

  running = true;

  get("refresh").disabled = true;
  get("status").textContent = "Checking…";
  get("message").textContent = "Waiting for the API response.";

  const summary = document.querySelector(".summary");
  summary.dataset.state = "";

  for (const key of ["postgres", "redis", "storage"]) {
    get(key).textContent = "Unknown";
    get(key).dataset.state = "";
  }

  get("http").textContent = "—";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  const start = performance.now();

  try {
    const response = await fetch("/health", {
      cache: "no-store",
      signal: controller.signal,
    });

    get("http").textContent = String(response.status);

    const data = await response.json();
    const healthy =
      response.ok &&
      data?.status === "ok" &&
      ["postgres", "redis", "storage"].every(
        (key) => data[key] === "connected",
      );

    for (const key of ["postgres", "redis", "storage"]) {
      if (data?.[key] === "connected") {
        get(key).textContent = "Connected";
        get(key).dataset.state = "ok";
      }
    }

    summary.dataset.state = healthy ? "ok" : "error";
    get("status").textContent = healthy
      ? "All systems operational"
      : "Service degraded";
    get("message").textContent = healthy
      ? "All dependency checks passed."
      : typeof data?.message === "string"
        ? data.message
        : "The API did not return a complete healthy response.";
  } catch (error) {
    summary.dataset.state = "error";
    get("status").textContent = "Health check unavailable";
    get("message").textContent =
      error.name === "AbortError"
        ? "The API did not respond within 10 seconds."
        : "Could not retrieve a valid health response. Check API connectivity and proxy configuration.";
  } finally {
    clearTimeout(timeout);
    get("latency").textContent = `${Math.round(performance.now() - start)} ms`;
    get("checked").textContent = new Date().toLocaleString();
    get("refresh").disabled = false;
    running = false;
  }
}

get("refresh").addEventListener("click", checkHealth);

checkHealth();

setInterval(checkHealth, 30000);
