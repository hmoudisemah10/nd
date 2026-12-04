const state = {
  category: "All",
  search: "",
  items: [],
};

const healthPill = document.getElementById("health-pill");
const healthText = document.getElementById("health-text");
const refreshBtn = document.getElementById("refresh-btn");
const itemForm = document.getElementById("item-form");
const titleInput = document.getElementById("title-input");
const categorySelect = document.getElementById("category-select");
const descriptionInput = document.getElementById("description-input");
const submitBtn = document.getElementById("submit-btn");
const submitLabel = document.getElementById("submit-label");
const formFeedback = document.getElementById("form-feedback");
const searchInput = document.getElementById("search-input");
const categoryPills = document.getElementById("category-pills");
const itemsCount = document.getElementById("items-count");
const itemsError = document.getElementById("items-error");
const itemsLoading = document.getElementById("items-loading");
const emptyState = document.getElementById("empty-state");
const itemsGrid = document.getElementById("items-grid");

function showFeedback(el, message, type) {
  el.textContent = message;
  el.classList.remove("hidden", "feedback-success", "feedback-error");
  el.classList.add(type === "success" ? "feedback-success" : "feedback-error");
}

function hideElement(el) {
  el.classList.add("hidden");
}

function formatDate(isoString) {
  if (!isoString) return "";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function checkHealth() {
  healthPill.classList.remove("status-ok", "status-error");
  healthPill.classList.add("status-checking");
  healthText.textContent = "Checking Supabase...";

  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || "Health check failed");
    }
    healthPill.classList.remove("status-checking", "status-error");
    healthPill.classList.add("status-ok");
    healthText.textContent = `Supabase connected (${data.table})`;
  } catch (err) {
    healthPill.classList.remove("status-checking", "status-ok");
    healthPill.classList.add("status-error");
    healthText.textContent = err.message || "Supabase disconnected";
  }
}

function renderItems(items) {
  itemsGrid.replaceChildren();
  itemsCount.textContent = String(items.length);

  if (items.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  for (const item of items) {
    const card = document.createElement("article");
    card.className = "item-card";

    const body = document.createElement("div");

    const top = document.createElement("div");
    top.className = "card-top";

    const titleEl = document.createElement("h3");
    titleEl.className = "card-title";
    titleEl.textContent = item.title;

    const badge = document.createElement("span");
    badge.className = "category-badge";
    badge.textContent = item.category || "General";

    top.append(titleEl, badge);

    const descEl = document.createElement("p");
    descEl.className = item.description ? "card-description" : "card-description empty";
    descEl.textContent = item.description || "No description provided.";

    body.append(top, descEl);

    const footer = document.createElement("div");
    footer.className = "card-footer";

    const dateEl = document.createElement("span");
    dateEl.className = "card-date";
    dateEl.textContent = formatDate(item.created_at);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => handleDelete(item.id, deleteBtn));

    footer.append(dateEl, deleteBtn);
    card.append(body, footer);
    itemsGrid.append(card);
  }
}

async function fetchItems() {
  hideElement(itemsError);
  hideElement(emptyState);
  itemsLoading.classList.remove("hidden");

  try {
    const params = new URLSearchParams();
    if (state.category && state.category !== "All") {
      params.set("category", state.category);
    }
    if (state.search.trim()) {
      params.set("q", state.search.trim());
    }
    const query = params.toString();
    const res = await fetch(`/api/items${query ? `?${query}` : ""}`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || "Failed to load items");
    }
    state.items = data;
    renderItems(state.items);
  } catch (err) {
    itemsGrid.replaceChildren();
    itemsCount.textContent = "0";
    showFeedback(itemsError, err.message || "Could not fetch items.", "error");
  } finally {
    itemsLoading.classList.add("hidden");
  }
}

async function handleCreate(event) {
  event.preventDefault();
  hideElement(formFeedback);

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const category = categorySelect.value;

  if (!title) {
    showFeedback(formFeedback, "Please enter a title before posting.", "error");
    titleInput.focus();
    return;
  }

  submitBtn.disabled = true;
  submitLabel.textContent = "Posting...";

  try {
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, category }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || "Failed to create item");
    }

    itemForm.reset();
    showFeedback(formFeedback, `Posted "${data.title}" to Supabase.`, "success");
    await fetchItems();
  } catch (err) {
    showFeedback(formFeedback, err.message || "Error posting item.", "error");
  } finally {
    submitBtn.disabled = false;
    submitLabel.textContent = "Post to Supabase";
  }
}

async function handleDelete(itemId, button) {
  hideElement(itemsError);
  button.disabled = true;
  button.textContent = "Deleting...";

  try {
    const res = await fetch(`/api/items/${itemId}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || "Failed to delete item");
    }
    await fetchItems();
  } catch (err) {
    showFeedback(itemsError, err.message || "Could not delete item.", "error");
    button.disabled = false;
    button.textContent = "Delete";
  }
}

categoryPills.addEventListener("click", (event) => {
  const pill = event.target.closest(".pill");
  if (!pill) return;

  for (const el of categoryPills.querySelectorAll(".pill")) {
    el.classList.remove("active");
  }
  pill.classList.add("active");
  state.category = pill.dataset.category || "All";
  fetchItems();
});

let searchTimer = null;
searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    fetchItems();
  }, 250);
});

refreshBtn.addEventListener("click", () => {
  checkHealth();
  fetchItems();
});

itemForm.addEventListener("submit", handleCreate);

checkHealth();
fetchItems();
