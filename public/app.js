const app = document.getElementById("app");

const STATUS_OPTIONS = [
  { value: "", label: "Velja stöðu" },
  { value: "KOMIÐ", label: "KOMIÐ" },
  { value: "KEMUR SEINNA", label: "KEMUR SEINNA" },
  { value: "VERÐUR EKKI GERT", label: "VERÐUR EKKI GERT" },
];

const FS20_UNC_PATH = "\\\\fs20.itnet.is\\Taeknigolf\\Besta Deild 2026";
const FS20_FILE_URL = "file://///fs20.itnet.is/Taeknigolf/Besta%20Deild%202026";

const state = {
  route: window.location.hash.replace("#", "") || "/",
  landing: null,
  schedules: {
    karlar: null,
    konur: null,
  },
  filters: {
    karlar: "",
    konur: "",
  },
  dirty: {
    karlar: false,
    konur: false,
  },
  message: "",
  messageType: "info",
};

function statusClass(status) {
  if (status === "KOMIÐ") return "slot-komid";
  if (status === "KEMUR SEINNA") return "slot-seinna";
  if (status === "VERÐUR EKKI GERT") return "slot-ekki";
  return "slot-empty";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function slotCodeDisplayValue(code) {
  const normalized = slotCodeStorageValue(code);
  if (!normalized) return "";
  return `${normalized}.mxf`;
}

function slotCodeStorageValue(value) {
  const base = String(value || "").trim().replace(/\.mxf$/i, "").trim();
  if (!base) return "";
  return base.toUpperCase();
}

async function fetchJson(url, options) {
  const timeoutMs = 20000;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  const targetUrl = new URL(url, window.location.origin).toString();

  try {
    const response = await fetch(url, {
      ...(options || {}),
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") || "";
    const isJson = contentType.toLowerCase().includes("application/json");
    let data;

    if (isJson) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = { error: text || `HTTP ${response.status}` };
    }

    if (!response.ok) {
      throw new Error(data.error || `Request failed (HTTP ${response.status})`);
    }

    return data;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s while contacting ${targetUrl}.`);
    }

    if (error instanceof TypeError && String(error.message || "").toLowerCase().includes("fetch")) {
      throw new Error(
        `Failed to reach Besta API at ${targetUrl}. Check that the Besta server is running and that you opened the page from the same host/port.`
      );
    }

    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function ensureLanding() {
  if (!state.landing) {
    state.landing = await fetchJson("/api/landing");
  }
}

async function ensureSchedule(category) {
  if (!state.schedules[category]) {
    state.schedules[category] = await fetchJson(`/api/schedules/${category}`);
  }
}

function navButton(label, route, kind = "secondary") {
  return `<button class="nav-button ${kind}" data-route="${route}">${label}</button>`;
}

function fs20PathControl() {
  return `
    <div class="fs20-path-wrap" title="FS20 path">
      <span class="fs20-path-label">FS20</span>
      <input
        class="fs20-path-input"
        type="text"
        value="${escapeHtml(FS20_UNC_PATH)}"
        readonly
        data-select-fs20="true"
        aria-label="FS20 path"
      />
      <button class="fs20-copy-button" type="button" data-copy-fs20="true">Copy</button>
    </div>
  `;
}

function renderLanding() {
  const content = state.landing;
  return `
    <main class="page">
      <section class="hero">
        <div class="hero-header">
          <h1 class="hero-title-wrap">
            <img
              src="/BES_BD_black.png"
              alt="Besta 2026 logo"
              class="hero-logo"
              onerror="this.style.display='none'"
            />
            <span>${escapeHtml(content.title)}</span>
          </h1>
          <p>${escapeHtml(content.intro)}</p>
        </div>
        <div class="hero-body">
          <div class="button-row">
            ${navButton("Karlar", "/karlar", "primary")}
            ${navButton("Konur", "/konur")}
            ${fs20PathControl()}
          </div>
          <div class="section-grid">
            ${content.sections.map((section) => `
              <article class="info-card">
                <h2>${escapeHtml(section.title)}</h2>
                <ul>
                  ${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
                </ul>
              </article>
            `).join("")}
          </div>
        </div>
      </section>
    </main>
  `;
}

function renderSchedule(category) {
  const schedule = state.schedules[category];
  const other = category === "karlar" ? "konur" : "karlar";
  const allDates = Array.from(new Set(schedule.rows.map((row) => row.date).filter(Boolean)));
  const activeDate = state.filters[category] || "";
  const visibleRows = schedule.rows
    .map((row, rowIndex) => ({ row, rowIndex }))
    .filter((entry) => !activeDate || entry.row.date === activeDate);
  return `
    <main class="page">
      <div class="toolbar">
        <div>
          <div class="button-row">
            ${navButton("Forsíða", "/")}
            ${navButton(category === "karlar" ? "Konur" : "Karlar", `/${other}`)}
            ${fs20PathControl()}
          </div>
          <h1>${escapeHtml(schedule.title)}</h1>
          <div class="status-note">Smelltu í T-númer reit og veldu stöðu. Notaðu Sækja breytingar til að lesa nýja leiki úr Excel án þess að tapa vistuðum stöðum.</div>
        </div>
        <div class="button-row">
          <label class="filter-wrap">
            <span>Sía dagsetningu</span>
            <select class="filter-select" data-filter-date="${category}">
              <option value="">Allar dagsetningar</option>
              ${allDates.map((date) => `<option value="${escapeHtml(date)}" ${date === activeDate ? "selected" : ""}>${escapeHtml(date)}</option>`).join("")}
            </select>
          </label>
          <button class="add-row-button" data-sync="${category}">Sækja breytingar</button>
          <button class="save-button" data-save="${category}">Vista breytingar</button>
        </div>
      </div>
      <div class="${state.message ? "banner" : "banner hidden"} ${state.messageType === "error" ? "error" : ""}">${escapeHtml(state.message)}</div>
      <section class="table-shell">
        <div class="table-wrap">
          <table class="schedule-table">
            <thead>
              <tr>
                ${schedule.headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${visibleRows.map(({ row, rowIndex }) => `
                <tr>
                  <td><input class="row-input" data-field="date" data-category="${category}" data-row-index="${rowIndex}" value="${escapeHtml(row.date)}" /></td>
                  <td><input class="row-input match-input" data-field="match" data-category="${category}" data-row-index="${rowIndex}" value="${escapeHtml(row.match)}" /></td>
                  ${["a", "b", "c", "d"].map((slotKey) => {
                    const slot = row.slots[slotKey] || { code: "", status: "" };
                    return `
                      <td>
                        <div class="slot-cell ${statusClass(slot.status)}">
                          <div class="slot-code-wrap">
                            <input class="row-input slot-code-input" data-field="slot-code" data-copy-mxf="true" data-slot-key="${slotKey}" data-category="${category}" data-row-index="${rowIndex}" value="${escapeHtml(slotCodeDisplayValue(slot.code))}" placeholder="T00000000-0000.mxf" />
                          </div>
                          <select class="slot-select" data-field="slot-status" data-slot-key="${slotKey}" data-category="${category}" data-row-index="${rowIndex}">
                            ${STATUS_OPTIONS.map((option) => `<option value="${escapeHtml(option.value)}" ${option.value === slot.status ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}
                          </select>
                        </div>
                      </td>
                    `;
                  }).join("")}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="footer-actions">
          <div class="status-note">${schedule.rows.length} línur í skránni.</div>
          <div class="status-note">Litir: grænt = KOMIÐ, gult = KEMUR SEINNA, appelsínugult = VERÐUR EKKI GERT.</div>
        </div>
      </section>
    </main>
  `;
}

function currentCategory() {
  if (state.route === "/karlar") return "karlar";
  if (state.route === "/konur") return "konur";
  return null;
}

async function render() {
  const category = currentCategory();
  if (category) {
    await ensureSchedule(category);
    app.innerHTML = renderSchedule(category);
  } else {
    await ensureLanding();
    app.innerHTML = renderLanding();
  }
}

function markDirty(category) {
  state.dirty[category] = true;
  state.message = "Óvistaðar breytingar.";
  state.messageType = "info";
}

function updateInput(target) {
  const category = target.dataset.category;
  const rowIndex = Number(target.dataset.rowIndex);
  const schedule = state.schedules[category];
  const row = schedule.rows[rowIndex];
  if (!row) return;

  const field = target.dataset.field;
  if (field === "date") row.date = target.value;
  if (field === "match") row.match = target.value;
  if (field === "slot-code") row.slots[target.dataset.slotKey].code = slotCodeStorageValue(target.value);
  if (field === "slot-status") row.slots[target.dataset.slotKey].status = target.value;

  markDirty(category);
  if (field === "slot-status") {
    render();
  }
}

async function saveSchedule(category) {
  const schedule = state.schedules[category];
  await fetchJson(`/api/schedules/${category}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(schedule),
  });
  state.dirty[category] = false;
  state.message = "Breytingar vistaðar.";
  state.messageType = "info";
  await render();
}

async function syncFromExcel(category) {
  if (state.dirty[category]) {
    await saveSchedule(category);
  }

  const result = await fetchJson(`/api/schedules/${category}/sync-from-excel`, {
    method: "POST",
  });

  state.schedules[category] = await fetchJson(`/api/schedules/${category}`);
  state.message = `Sækja breytingar lokið: bætt við ${result.added ?? 0} nýjum leikjum.`;
  state.messageType = "info";
  await render();
}

window.addEventListener("hashchange", async () => {
  state.route = window.location.hash.replace("#", "") || "/";
  state.message = "";
  await render();
});

app.addEventListener("click", async (event) => {
  const route = event.target.dataset.route;
  if (route) {
    window.location.hash = route;
    return;
  }

  if (event.target.dataset.copyMxf !== undefined) {
    const input = event.target;
    const code = slotCodeStorageValue(input.value);
    if (code) {
      try {
        await navigator.clipboard.writeText(code + ".mxf");
        state.message = `Afritað: ${code}.mxf`;
        state.messageType = "info";
        await render();
        setTimeout(() => {
          state.message = "";
          render();
        }, 2000);
      } catch {
        // clipboard not available, silent fail
      }
    }
    return;
  }

  if (event.target.dataset.selectFs20 !== undefined) {
    event.target.focus();
    event.target.select();
    return;
  }

  if (event.target.dataset.copyFs20 !== undefined) {
    try {
      await navigator.clipboard.writeText(FS20_UNC_PATH);
      state.message = `FS20 slóð afrituð: ${FS20_UNC_PATH}`;
    } catch {
      state.message = `Opnaðu Explorer (Win+E) og sláðu inn: ${FS20_UNC_PATH}`;
    }
    state.messageType = "info";
    await render();
    setTimeout(() => { state.message = ""; render(); }, 6000);
    return;
  }

  const save = event.target.dataset.save;
  if (save) {
    try {
      await saveSchedule(save);
    } catch (error) {
      state.message = error.message;
      state.messageType = "error";
      await render();
    }
    return;
  }

  const syncCategory = event.target.dataset.sync;
  if (syncCategory) {
    try {
      await syncFromExcel(syncCategory);
    } catch (error) {
      state.message = error.message;
      state.messageType = "error";
      await render();
    }
    return;
  }
});

app.addEventListener("input", (event) => {
  const field = event.target.dataset.field;
  if (!field) return;
  updateInput(event.target);
});

app.addEventListener("change", (event) => {
  const filterCategory = event.target.dataset.filterDate;
  if (filterCategory) {
    state.filters[filterCategory] = event.target.value || "";
    render();
    return;
  }

  const field = event.target.dataset.field;
  if (!field) return;
  updateInput(event.target);
});

render().catch((error) => {
  state.message = error.message;
  state.messageType = "error";
  app.innerHTML = `<main class="page"><div class="banner error">${escapeHtml(error.message)}</div></main>`;
});
