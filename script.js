
const STORAGE_KEY = "encuentralo_objects_v1";
const THEME_KEY = "encuentralo_theme_v1";

const starterObjects = [
  {
    id: "sample-1",
    name: "Memoria USB negra",
    category: "Memorias USB",
    grade: "2do Técnico",
    place: "Laboratorio de Informática",
    date: "2026-12-10",
    description: "Memoria USB de color negro encontrada cerca de una computadora del laboratorio.",
    icon: "▣",
    status: "disponible"
  },
  {
    id: "sample-2",
    name: "Audífonos blancos",
    category: "Audífonos",
    grade: "1ro Técnico",
    place: "Aula de clases",
    date: "2026-12-11",
    description: "Audífonos blancos con cable. Se encontraron al finalizar la jornada.",
    icon: "♫",
    status: "disponible"
  },
  {
    id: "sample-3",
    name: "Calculadora científica",
    category: "Calculadoras",
    grade: "3ro Técnico",
    place: "Pasillo del bloque técnico",
    date: "2026-12-12",
    description: "Calculadora científica de color oscuro. Consultar con el docente responsable.",
    icon: "⌗",
    status: "recuperado"
  }
];

const grid = document.getElementById("objectGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const gradeFilter = document.getElementById("gradeFilter");
const statusFilter = document.getElementById("statusFilter");
const dateFrom = document.getElementById("dateFrom");
const dateTo = document.getElementById("dateTo");

const emptyState = document.getElementById("emptyState");
const resultsCount = document.getElementById("resultsCount");
const form = document.getElementById("objectForm");
const photoInput = document.getElementById("photoInput");
const photoPreview = document.getElementById("photoPreview");
const feedback = document.getElementById("formFeedback");
const dialog = document.getElementById("detailDialog");

let selectedPhoto = "";
let statusChart = null;
let categoryChart = null;

function loadObjects() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const data = saved ? JSON.parse(saved) : starterObjects;

    return data.map(item => ({
      ...item,
      status: item.status || "disponible"
    }));
  } catch {
    return starterObjects.map(item => ({ ...item }));
  }
}

let objects = loadObjects();

function saveObjects() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(objects));
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function formatDate(date) {
  if (!date) return "Fecha no indicada";

  const parsed = new Date(date + "T12:00:00");

  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("es-EC", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
}

// ESTADÍSTICAS
function updateStatistics() {
  const total = objects.length;
  const available = objects.filter(item => item.status === "disponible").length;
  const recovered = objects.filter(item => item.status === "recuperado").length;

  document.getElementById("totalObjects").textContent = total;
  document.getElementById("availableObjects").textContent = available;
  document.getElementById("recoveredObjects").textContent = recovered;

  updateCharts(available, recovered);
}

// GRÁFICOS
function updateCharts(available, recovered) {
  if (!window.Chart) return;

  const statusCanvas = document.getElementById("statusChart");
  const categoryCanvas = document.getElementById("categoryChart");

  if (!statusCanvas || !categoryCanvas) return;

  if (statusChart) {
    statusChart.data.datasets[0].data = [available, recovered];
    statusChart.update();
  } else {
    statusChart = new Chart(statusCanvas, {
      type: "doughnut",
      data: {
        labels: ["Disponibles", "Recuperados"],
        datasets: [{
          data: [available, recovered],
          backgroundColor: ["#38bdf8", "#8b5cf6"],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom"
          }
        }
      }
    });
  }

  const categories = {};

  objects.forEach(item => {
    categories[item.category] = (categories[item.category] || 0) + 1;
  });

  const labels = Object.keys(categories);
  const values = Object.values(categories);

  if (categoryChart) {
    categoryChart.data.labels = labels;
    categoryChart.data.datasets[0].data = values;
    categoryChart.update();
  } else {
    categoryChart = new Chart(categoryCanvas, {
      type: "bar",
      data: {
        labels,
        datasets: [{
          label: "Objetos registrados",
          data: values,
          backgroundColor: "#2563eb",
          borderRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              precision: 0
            }
          }
        }
      }
    });
  }
}

// BÚSQUEDA Y FILTROS
function renderObjects() {
  const term = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const grade = gradeFilter.value;
  const status = statusFilter.value;
  const from = dateFrom.value;
  const to = dateTo.value;

  const filtered = objects.filter(item => {
    const haystack = (
      `${item.name} ${item.description} ${item.place} ${item.category}`
    ).toLowerCase();

    const matchesTerm = !term || haystack.includes(term);
    const matchesCategory = !category || item.category === category;
    const matchesGrade = !grade || item.grade === grade;
    const matchesStatus = !status || item.status === status;
    const matchesFrom = !from || item.date >= from;
    const matchesTo = !to || item.date <= to;

    return (
      matchesTerm &&
      matchesCategory &&
      matchesGrade &&
      matchesStatus &&
      matchesFrom &&
      matchesTo
    );
  });

  resultsCount.textContent =
    `Mostrando ${filtered.length} de ${objects.length} objetos registrados`;

  grid.innerHTML = filtered.map(item => `
    <article class="object-card">
      <div class="object-photo">
        ${
          item.photo
            ? `<img src="${item.photo}" alt="${escapeHTML(item.name)}">`
            : `<div class="object-placeholder">${escapeHTML(item.icon || "⌕")}</div>`
        }

        <span class="object-course">${escapeHTML(item.grade)}</span>
      </div>

      <div class="object-info">
        <span class="object-category">${escapeHTML(item.category)}</span>

        <span class="status-badge ${item.status}">
          ${item.status === "recuperado" ? "✓ Recuperado" : "● Disponible"}
        </span>

        <h3>${escapeHTML(item.name)}</h3>
        <p>${escapeHTML(item.description)}</p>

        <div class="object-meta">
          <span>⌖ ${escapeHTML(item.place)}</span>
          <span>${formatDate(item.date)}</span>
        </div>

        <div class="card-actions">
          <button class="detail-btn" data-detail="${escapeHTML(item.id)}" type="button">
            Ver detalles →
          </button>

          <button
            class="status-btn"
            data-toggle-status="${escapeHTML(item.id)}"
            type="button">
            ${item.status === "recuperado" ? "Reactivar" : "Marcar recuperado"}
          </button>

          <button
            class="delete-btn"
            data-delete="${escapeHTML(item.id)}"
            type="button">
            Eliminar
          </button>
        </div>
      </div>
    </article>
  `).join("");

  emptyState.classList.toggle("hidden", filtered.length !== 0);

  updateStatistics();
}

// DETALLES
function showDetails(id) {
  const item = objects.find(entry => entry.id === id);
  if (!item) return;

  document.getElementById("detailContent").innerHTML = `
    ${
      item.photo
        ? `<img class="detail-image" src="${item.photo}" alt="${escapeHTML(item.name)}">`
        : ""
    }

    <span class="detail-label">
      ${escapeHTML(item.category)} · ${escapeHTML(item.grade)}
    </span>

    <h2>${escapeHTML(item.name)}</h2>

    <span class="status-badge ${item.status}">
      ${item.status === "recuperado" ? "✓ Recuperado" : "● Disponible"}
    </span>

    <p>${escapeHTML(item.description)}</p>

    <p>
      <strong>Lugar:</strong> ${escapeHTML(item.place)}<br>
      <strong>Fecha:</strong> ${formatDate(item.date)}
    </p>

    <div class="privacy-note">
      Para confirmar si es tuyo y recuperarlo, acude al docente
      o responsable autorizado. No se publican datos personales.
    </div>
  `;

  dialog.showModal();
}

// ACCIONES DE LAS TARJETAS
grid.addEventListener("click", event => {
  const detailButton = event.target.closest("[data-detail]");
  const statusButton = event.target.closest("[data-toggle-status]");
  const deleteButton = event.target.closest("[data-delete]");

  if (detailButton) {
    showDetails(detailButton.dataset.detail);
    return;
  }

  if (statusButton) {
    const item = objects.find(
      entry => entry.id === statusButton.dataset.toggleStatus
    );

    if (!item) return;

    const previousStatus = item.status;

    item.status = previousStatus === "disponible"
      ? "recuperado"
      : "disponible";

    try {
      saveObjects();
      renderObjects();
    } catch {
      item.status = previousStatus;
      alert("No se pudo guardar el cambio.");
    }

    return;
  }

  if (deleteButton) {
    const index = objects.findIndex(
      entry => entry.id === deleteButton.dataset.delete
    );

    if (index === -1) return;

    const item = objects[index];

    const confirmed = confirm(
      `¿Deseas eliminar definitivamente el registro de "${item.name}"?`
    );

    if (!confirmed) return;

    const removed = objects.splice(index, 1)[0];

    try {
      saveObjects();
      renderObjects();
    } catch {
      objects.splice(index, 0, removed);
      alert("No se pudo eliminar el registro.");
    }
  }
});

// EVENTOS DE FILTROS
[
  searchInput,
  categoryFilter,
  gradeFilter,
  statusFilter,
  dateFrom,
  dateTo
].forEach(control => {
  control.addEventListener("input", renderObjects);
});

// CERRAR DETALLES
document.getElementById("dialogClose").addEventListener("click", () => {
  dialog.close();
});

dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});

// FOTOGRAFÍAS
photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];

  selectedPhoto = "";
  photoPreview.classList.add("hidden");

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    feedback.textContent = "Selecciona un archivo de imagen.";
    photoInput.value = "";
    return;
  }

  if (file.size > 1.5 * 1024 * 1024) {
    feedback.textContent = "La fotografía debe pesar menos de 1.5 MB.";
    photoInput.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    selectedPhoto = reader.result;

    photoPreview.innerHTML = `
      <img src="${selectedPhoto}" alt="Vista previa de la fotografía">
      <div class="field-help">Fotografía lista para publicar.</div>
    `;

    photoPreview.classList.remove("hidden");
  };

  reader.readAsDataURL(file);
});

// REGISTRAR OBJETOS
form.addEventListener("submit", event => {
  event.preventDefault();

  const data = new FormData(form);

  const item = {
    id: window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : String(Date.now()),

    name: data.get("name").trim(),
    category: data.get("category"),
    grade: data.get("grade"),
    place: data.get("place").trim(),
    description: data.get("description").trim(),
    date: data.get("date"),
    photo: selectedPhoto,
    icon: "⌕",
    status: "disponible"
  };

  if (
    !item.name ||
    !item.category ||
    !item.grade ||
    !item.place ||
    !item.description ||
    !item.date
  ) return;

  objects.unshift(item);

  try {
    saveObjects();
  } catch {
    objects.shift();
    feedback.textContent =
      "No se pudo guardar. Prueba con una fotografía más pequeña.";
    return;
  }

  form.reset();
  selectedPhoto = "";
  photoPreview.classList.add("hidden");

  feedback.textContent =
    "¡Objeto registrado correctamente en este navegador!";

  renderObjects();

  document.getElementById("buscar").scrollIntoView({
    behavior: "smooth"
  });
});

// MODO OSCURO Y CLARO
const themeToggle = document.getElementById("themeToggle");

function applyTheme(theme) {
  document.body.classList.toggle("dark-mode", theme === "dark");
  themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"
  );

  localStorage.setItem(THEME_KEY, theme);
}

const savedTheme = localStorage.getItem(THEME_KEY) || "light";
applyTheme(savedTheme);

themeToggle.addEventListener("click", () => {
  const isDark = document.body.classList.contains("dark-mode");
  applyTheme(isDark ? "light" : "dark");
});

// CÓDIGO QR
function createQRCode() {
  const qrContainer = document.getElementById("qrCode");
  const qrMessage = document.getElementById("qrMessage");

  if (!qrContainer || !qrMessage) return;

  const currentURL = window.location.href;
  const isPublicURL =
    window.location.protocol === "https:" ||
    (
      window.location.protocol === "http:" &&
      !["localhost", "127.0.0.1"].includes(window.location.hostname)
    );

  if (!isPublicURL) {
    qrMessage.textContent =
      "Publica primero la página en Internet para generar un QR que puedan escanear otros estudiantes.";
    return;
  }

  if (!window.QRCode) {
    qrMessage.textContent =
      "No se pudo cargar el generador QR. Revisa tu conexión a Internet.";
    return;
  }

  qrContainer.innerHTML = "";

  new QRCode(qrContainer, {
    text: currentURL,
    width: 180,
    height: 180,
    colorDark: "#142d4e",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });

  qrMessage.textContent =
    "Escanea este código para visitar la página.";
}

// MENÚ RESPONSIVE
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

menuToggle.addEventListener("click", () => {
  mainNav.classList.toggle("open");
});

mainNav.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");
  });
});

// INICIAR SISTEMA
renderObjects();
createQRCode();
