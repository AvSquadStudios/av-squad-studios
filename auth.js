import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://wfgninxsddqbdjfyugxf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_BfZGmpyj0FouGojru-rqwg_50LN-K9L";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const modal = document.getElementById("accountModal");
const openButton = document.getElementById("accountAccess");
const closeButton = document.getElementById("accountClose");
const form = document.getElementById("authForm");
const tabs = document.getElementById("accountTabs");
const nameWrap = document.getElementById("authNameWrap");
const nameInput = document.getElementById("authName");
const emailInput = document.getElementById("authEmail");
const passwordInput = document.getElementById("authPassword");
const submitButton = document.getElementById("authSubmit");
const resetButton = document.getElementById("authReset");
const statusBox = document.getElementById("accountStatus");
const dashboard = document.getElementById("authorDashboard");
const intro = document.getElementById("accountIntro");
const title = document.getElementById("accountTitle");
let mode = "signin";

function message(text, error = false) {
  statusBox.textContent = text;
  statusBox.classList.toggle("error", error);
}
function openModal() {
  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}
function closeModal() {
  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
}
function setMode(nextMode) {
  mode = nextMode;
  tabs.querySelectorAll("button").forEach(button => button.classList.toggle("active", button.dataset.authMode === mode));
  nameWrap.hidden = mode !== "signup";
  nameInput.required = mode === "signup";
  passwordInput.autocomplete = mode === "signup" ? "new-password" : "current-password";
  submitButton.innerHTML = mode === "signup" ? 'Create Account <i class="fa-solid fa-arrow-right"></i>' : 'Sign In <i class="fa-solid fa-arrow-right"></i>';
  resetButton.hidden = mode !== "signin";
  title.textContent = mode === "signup" ? "Create your author account." : "Your story. Your space.";
  intro.textContent = mode === "signup" ? "Create a secure account to keep your AV Squad projects and updates in one place." : "Sign in to access your private author dashboard, project updates, and deliveries.";
  message("");
}
function showDashboard(user) {
  form.hidden = true;
  tabs.hidden = true;
  resetButton.hidden = true;
  dashboard.hidden = false;
  title.textContent = "Welcome back.";
  intro.textContent = "You are signed in to your AV Squad author account.";
  document.getElementById("dashboardName").textContent = user.user_metadata?.full_name || "Author";
  document.getElementById("dashboardEmail").textContent = user.email || "";
  message("");
}
function showAuth() {
  form.hidden = false;
  tabs.hidden = false;
  dashboard.hidden = true;
  setMode("signin");
}
openButton.addEventListener("click", async () => {
  openModal();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) showDashboard(user); else showAuth();
});
closeButton.addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
tabs.querySelectorAll("button").forEach(button => button.addEventListener("click", () => setMode(button.dataset.authMode)));
form.addEventListener("submit", async event => {
  event.preventDefault();
  submitButton.disabled = true;
  message(mode === "signup" ? "Creating your account..." : "Signing you in...");
  try {
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let result;
    if (mode === "signup") {
      result = await supabase.auth.signUp({
        email, password,
        options: {
          data: { full_name: nameInput.value.trim() },
          emailRedirectTo: window.location.origin + window.location.pathname
        }
      });
      if (result.error) throw result.error;
      if (result.data.session) showDashboard(result.data.user);
      else message("Account created. Please check your inbox for the verification email before signing in.");
    } else {
      result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      showDashboard(result.data.user);
    }
  } catch (error) {
    message(error.message || "Something went wrong. Please try again.", true);
  } finally {
    submitButton.disabled = false;
  }
});
resetButton.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  if (!email) return message("Enter your email address first, then choose Forgot your password.", true);
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  if (error) message(error.message, true);
  else message("Password reset instructions have been sent if that email belongs to an account.");
});
document.getElementById("authSignOut").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) message(error.message, true); else showAuth();
});
supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user && modal.classList.contains("active")) showDashboard(session.user);
});
document.addEventListener("keydown", event => { if (event.key === "Escape" && modal.classList.contains("active")) closeModal(); });
