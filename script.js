
// ==========================================
// CONEXIÓN CON SUPABASE
// ==========================================

const SUPABASE_URL = "https://ztdoatopztyfqcqehbcz.supabase.co";
const SUPABASE_KEY = "sb_publishable_Xw2OWCEj0Wcb5Rc9wg-2fQ_uvA273TT";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  // La sesión del responsable se cierra al recargar o cerrar la página
  { auth: { persistSession: false } }
);

let isStaff = false; // true cuando el responsable inicia sesión

const THEME_KEY = "encuentralo_theme_v1";

console.log("Conexión con Supabase configurada");

// ==========================================
// ELEMENTOS HTML
// ==========================================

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
let objects = [];

// ==========================================
// CONVERTIR DATOS DE SUPABASE
// ==========================================

function convertFromDatabase(row) {
  return {
    id: String(row.id),
    name: row.nombre,
    category: row.categoria,
    grade: row.curso,
    place: row.lugar,
    description: row.descripcion || "",
    date: row.fecha,
    status: row.estado || "disponible",
    photo: row.foto || "",
    icon: "⌕"
  };
}

// ==========================================
// CARGAR OBJETOS DESDE SUPABASE
// ==========================================

async function loadObjects() {
  grid.innerHTML = "<p>Cargando objetos registrados...</p>";

  const { data, error } = await supabaseClient
    .from("objetos_perdidos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error al cargar objetos:", error.message);
    // El aviso se muestra donde van las tarjetas, para que sea visible
    grid.innerHTML =
      "<p>No se pudieron cargar los objetos. Revisa tu conexión y recarga la página.</p>";
    resultsCount.textContent = "Sin conexión con la base de datos";
    return;
  }

  objects = (data || []).map(convertFromDatabase);

  renderObjects();

  console.log("Objetos cargados desde Supabase:", objects.length);
}

// ==========================================
// FUNCIONES GENERALES
// ==========================================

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

// ==========================================
// ESTADÍSTICAS
// ==========================================

function updateStatistics() {
  const total = objects.length;

  const available = objects.filter(
    item => item.status === "disponible"
  ).length;

  const recovered = objects.filter(
    item => item.status === "recuperado"
  ).length;

  document.getElementById("totalObjects").textContent = total;
  document.getElementById("availableObjects").textContent = available;
  document.getElementById("recoveredObjects").textContent = recovered;

  updateCharts(available, recovered);
}

// ==========================================
// GRÁFICOS
// ==========================================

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
    categories[item.category] =
      (categories[item.category] || 0) + 1;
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

// ==========================================
// BÚSQUEDA Y FILTROS
// ==========================================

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

    return (
      (!term || haystack.includes(term)) &&
      (!category || item.category === category) &&
      (!grade || item.grade === grade) &&
      (!status || item.status === status) &&
      (!from || item.date >= from) &&
      (!to || item.date <= to)
    );
  });

  resultsCount.textContent =
    `Mostrando ${filtered.length} de ${objects.length} objetos registrados`;

  grid.innerHTML = filtered.map(item => `
    <article class="object-card">
      <div class="object-photo">
        ${
          item.photo
            ? `<img src="${escapeHTML(item.photo)}" alt="${escapeHTML(item.name)}">`
            : `<div class="object-placeholder">${escapeHTML(item.icon)}</div>`
        }

        <span class="object-course">${escapeHTML(item.grade)}</span>
      </div>

      <div class="object-info">
        <span class="object-category">${escapeHTML(item.category)}</span>

        <span class="status-badge ${escapeHTML(item.status)}">
          ${item.status === "recuperado"
            ? "✓ Recuperado"
            : "● Disponible"}
        </span>

        <h3>${escapeHTML(item.name)}</h3>
        <p>${escapeHTML(item.description)}</p>

        <div class="object-meta">
          <span>⌖ ${escapeHTML(item.place)}</span>
          <span>${formatDate(item.date)}</span>
        </div>

        <div class="card-actions">
          <button
            class="detail-btn"
            data-detail="${escapeHTML(item.id)}"
            type="button">
            Ver detalles →
          </button>
          ${isStaff ? `
          <button
            class="btn btn-primary"
            data-status="${escapeHTML(item.id)}"
            type="button">
            ${item.status === "recuperado" ? "Marcar disponible" : "Marcar recuperado"}
          </button>` : ""}
        </div>
      </div>
    </article>
  `).join("");

  emptyState.classList.toggle("hidden", filtered.length !== 0);

  updateStatistics();
}

// ==========================================
// DETALLES DEL OBJETO
// ==========================================

function showDetails(id) {
  const item = objects.find(entry => entry.id === id);
  if (!item) return;

  document.getElementById("detailContent").innerHTML = `
    ${
      item.photo
        ? `<img class="detail-image" src="${escapeHTML(item.photo)}" alt="${escapeHTML(item.name)}">`
        : ""
    }

    <span class="detail-label">
      ${escapeHTML(item.category)} · ${escapeHTML(item.grade)}
    </span>

    <h2>${escapeHTML(item.name)}</h2>

    <span class="status-badge ${escapeHTML(item.status)}">
      ${item.status === "recuperado"
        ? "✓ Recuperado"
        : "● Disponible"}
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

// ==========================================
// EVENTOS DE LAS TARJETAS
// ==========================================

grid.addEventListener("click", event => {
  const detailButton = event.target.closest("[data-detail]");

  if (detailButton) {
    showDetails(detailButton.dataset.detail);
  }

  const statusButton = event.target.closest("[data-status]");

  if (statusButton) {
    changeStatus(statusButton);
  }
});

// ==========================================
// ACCESO DEL RESPONSABLE
// ==========================================

const loginDialog = document.getElementById("loginDialog");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const staffButton = document.getElementById("staffButton");

function setStaff(value) {
  isStaff = value;
  staffButton.textContent = value
    ? "Cerrar sesión del responsable"
    : "Acceso del responsable";
  renderObjects();
}

staffButton.addEventListener("click", async () => {
  if (isStaff) {
    await supabaseClient.auth.signOut();
    setStaff(false);
    return;
  }

  loginMessage.textContent = "";
  loginDialog.showModal();
});

document.getElementById("loginClose").addEventListener("click", () => {
  loginDialog.close();
});

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginMessage.textContent = "Ingresando...";

  const data = new FormData(loginForm);

  const { error } = await supabaseClient.auth.signInWithPassword({
    email: String(data.get("email")).trim(),
    password: String(data.get("password"))
  });

  if (error) {
    console.error("Error al ingresar:", error.message);
    loginMessage.textContent = "No se pudo ingresar. Revisa el correo y la contraseña.";
    return;
  }

  loginForm.reset();
  loginDialog.close();
  setStaff(true);
  document.getElementById("buscar").scrollIntoView({ behavior: "smooth" });
});

async function changeStatus(button) {
  const item = objects.find(entry => entry.id === button.dataset.status);
  if (!item) return;

  const newStatus = item.status === "recuperado" ? "disponible" : "recuperado";

  if (!confirm(`¿Marcar "${item.name}" como ${newStatus}?`)) return;

  button.disabled = true;

  const { data, error } = await supabaseClient
    .from("objetos_perdidos")
    .update({ estado: newStatus })
    .eq("id", item.id)
    .select("id");

  // Si RLS no lo permite, no hay error: simplemente no se cambia ninguna fila
  if (error || !data || data.length === 0) {
    console.error("Error al cambiar estado:", error ? error.message : "sin permiso");
    alert("No se pudo cambiar el estado. Revisa los permisos en Supabase.");
    button.disabled = false;
    return;
  }

  item.status = newStatus;
  renderObjects();
}

// ==========================================
// EVENTOS DE FILTROS
// ==========================================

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

// ==========================================
// CERRAR DETALLES
// ==========================================

document.getElementById("dialogClose").addEventListener("click", () => {
  dialog.close();
});

dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});

// ==========================================
// FOTOGRAFÍAS
// ==========================================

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
    feedback.textContent =
      "La fotografía debe pesar menos de 1.5 MB.";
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

// ==========================================
// REGISTRAR OBJETOS EN SUPABASE
// ==========================================

form.addEventListener("submit", async event => {
  event.preventDefault();

  const data = new FormData(form);

  const item = {
    nombre: String(data.get("name") || "").trim(),
    categoria: data.get("category"),
    curso: data.get("grade"),
    lugar: String(data.get("place") || "").trim(),
    descripcion: String(data.get("description") || "").trim(),
    fecha: data.get("date"),
    estado: "disponible",
    foto: selectedPhoto || null
  };

  if (
    !item.nombre ||
    !item.categoria ||
    !item.curso ||
    !item.lugar ||
    !item.descripcion ||
    !item.fecha
  ) {
    feedback.textContent = "Completa todos los campos obligatorios.";
    return;
  }

  const submitButton = form.querySelector('[type="submit"]');

  if (submitButton) submitButton.disabled = true;

  feedback.textContent = "Guardando objeto en la base de datos...";

  try {
    const { data: savedData, error } = await supabaseClient
      .from("objetos_perdidos")
      .insert([item])
      .select()
      .single();

    if (error) throw error;

    objects.unshift(convertFromDatabase(savedData));

    form.reset();
    selectedPhoto = "";
    photoPreview.classList.add("hidden");

    feedback.textContent =
      "¡Objeto registrado correctamente en Encuéntralo!";

    renderObjects();

    document.getElementById("buscar").scrollIntoView({
      behavior: "smooth"
    });

  } catch (error) {
    console.error("Error al registrar:", error.message);

    feedback.textContent =
      "No se pudo registrar el objeto. Revisa la conexión e inténtalo nuevamente.";

  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});

// ==========================================
// MODO OSCURO Y CLARO
// ==========================================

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

// ==========================================
// CÓDIGO QR
// ==========================================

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
      "Publica primero la página en Internet para generar un QR.";
    return;
  }

  if (!window.QRCode) {
    qrMessage.textContent =
      "No se pudo cargar el generador QR.";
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

// ==========================================
// MENÚ RESPONSIVE
// ==========================================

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

// ==========================================
// INICIAR SISTEMA
// ==========================================

createQRCode();
loadObjects();
