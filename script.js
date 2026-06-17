const navLinks = document.querySelectorAll(".nav a");
const authModal = document.querySelector("#authModal");
const authTabs = document.querySelectorAll("[data-auth-tab]");
const authForms = document.querySelectorAll(".auth-form");

function setStatus(form, message, type = "") {
  const status = form.querySelector(".form-status");
  if (!status) return;
  status.textContent = message;
  status.className = `form-status ${type}`.trim();
}

const apiBase = window.location.protocol === "file:" ? "http://localhost:4173" : window.location.origin;

function apiUrl(path) {
  return `${apiBase}${path}`;
}

function postJsonWithXhr(url, data) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.setRequestHeader("Content-Type", "application/json");

    request.onload = () => {
      let result = {};
      try {
        result = request.responseText ? JSON.parse(request.responseText) : {};
      } catch (error) {
        reject(new Error("Server returned an invalid response."));
        return;
      }

      if (request.status >= 200 && request.status < 300) {
        resolve(result);
      } else {
        reject(new Error(result.message || "Something went wrong."));
      }
    };

    request.onerror = () => reject(new Error("Could not reach the backend server."));
    request.send(JSON.stringify(data));
  });
}

async function postJson(path, data) {
  const url = apiUrl(path);

  if (!window.fetch) {
    return postJsonWithXhr(url, data);
  }

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  }).catch(() => null);

  if (!response) {
    return postJsonWithXhr(url, data);
  }

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong.");
  }

  return result;
}

function openAuth(mode) {
  authModal.classList.add("open");
  authModal.setAttribute("aria-hidden", "false");
  switchAuth(mode);
}

function closeAuth() {
  authModal.classList.remove("open");
  authModal.setAttribute("aria-hidden", "true");
}

function switchAuth(mode) {
  authTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.authTab === mode));
  authForms.forEach((form) => {
    const isActive = form.id === `${mode}Form`;
    form.classList.toggle("active", isActive);
    if (isActive) {
      setTimeout(() => form.querySelector("input").focus(), 50);
    }
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
  });
});

document.querySelectorAll("[data-open-auth]").forEach((button) => {
  button.addEventListener("click", () => openAuth(button.dataset.openAuth));
});

document.querySelector("[data-close-auth]").addEventListener("click", closeAuth);

authModal.addEventListener("click", (event) => {
  if (event.target === authModal) closeAuth();
});

authTabs.forEach((tab) => {
  tab.addEventListener("click", () => switchAuth(tab.dataset.authTab));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && authModal.classList.contains("open")) closeAuth();
});

document.querySelector("#signupForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  button.disabled = true;
  setStatus(form, "Creating account...");

  try {
    const formData = new FormData(form);
    const result = await postJson("/api/auth/register", {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password")
    });
    localStorage.setItem("botleagueToken", result.token);
    localStorage.setItem("botleagueUser", JSON.stringify(result.user));
    setStatus(form, result.message, "success");
    form.reset();
    setTimeout(closeAuth, 900);
  } catch (error) {
    setStatus(form, error.message, "error");
  } finally {
    button.disabled = false;
  }
});

document.querySelector("#loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  button.disabled = true;
  setStatus(form, "Logging in...");

  try {
    const formData = new FormData(form);
    const result = await postJson("/api/auth/login", {
      email: formData.get("email"),
      password: formData.get("password")
    });
    localStorage.setItem("botleagueToken", result.token);
    localStorage.setItem("botleagueUser", JSON.stringify(result.user));
    setStatus(form, result.message, "success");
    form.reset();
    setTimeout(closeAuth, 900);
  } catch (error) {
    setStatus(form, error.message, "error");
  } finally {
    button.disabled = false;
  }
});

document.querySelectorAll(".contact-form").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const original = button.textContent;
    button.disabled = true;
    button.textContent = "SENDING...";
    setStatus(form, "Saving submission...");

    try {
      const formData = new FormData(form);
      const result = await postJson("/api/contact", {
        role: formData.get("role") || form.dataset.role,
        name: formData.get("name"),
        location: formData.get("location"),
        enroll: formData.get("enroll")
      });
      setStatus(form, result.message, "success");
      form.reset();
    } catch (error) {
      setStatus(form, error.message, "error");
    } finally {
      button.textContent = original;
      button.disabled = false;
    }
  });
});

document.querySelectorAll(".btn").forEach((button) => {
  button.addEventListener("pointerdown", () => button.style.transform = "translateY(1px)");
  button.addEventListener("pointerup", () => button.style.transform = "");
  button.addEventListener("pointerleave", () => button.style.transform = "");
});
