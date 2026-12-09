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
  title.textContent = "Your Author Space.";
  intro.textContent = "Manage your AV Squad experience and share your feedback.";
  document.getElementById("dashboardName").textContent = user.user_metadata?.full_name || "Author";
  document.getElementById("dashboardEmail").textContent = user.email || "";
  const displayName = document.getElementById("reviewDisplayName");
  if (displayName && !displayName.value) displayName.value = user.user_metadata?.full_name || "";
  message("");
  loadMyReviews(user);
  loadAdminReviews(user);
}
function showAuth() {
  form.hidden = false;
  tabs.hidden = false;
  dashboard.hidden = true;
  setMode("signin");
}

const reviewForm = document.getElementById("authorReviewForm");
const reviewStatus = document.getElementById("reviewStatus");
const reviewSubmit = document.getElementById("reviewSubmit");
const myReviews = document.getElementById("myReviews");
const adminWorkspace = document.getElementById("adminReviewWorkspace");
const adminReviewList = document.getElementById("adminReviewList");

function reviewMessage(text, error = false) {
  if (!reviewStatus) return;
  reviewStatus.textContent = text;
  reviewStatus.classList.toggle("error", error);
}
function safeText(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = value ?? "";
  return node;
}
function reviewCard(review, admin = false) {
  const card = document.createElement("article");
  card.className = "portal-review-card";
  const heading = document.createElement("div");
  heading.className = "portal-review-heading";
  heading.append(safeText("strong", "", review.display_name || "Author"));
  heading.append(safeText("span", "review-stars", "★".repeat(Number(review.rating)) + "☆".repeat(5 - Number(review.rating))));
  card.append(heading);
  card.append(safeText("p", "review-meta", (review.service || "AV Squad service") + " · " + (review.status || "pending").toUpperCase()));
  if (review.review_text) card.append(safeText("p", "portal-review-copy", review.review_text));
  if (review.video_path) {
    const video = document.createElement("video");
    video.className = "portal-review-video";
    video.controls = true;
    video.preload = "metadata";
    card.append(video);
    supabase.storage.from("review-videos").createSignedUrl(review.video_path, 3600)
      .then(({data}) => { if (data?.signedUrl) video.src = data.signedUrl; });
  }
  if (admin) {
    const actions = document.createElement("div");
    actions.className = "review-admin-actions";
    if (review.status !== "approved") {
      const approve = document.createElement("button");
      approve.type = "button"; approve.className = "btn btn-primary";
      approve.textContent = "Approve";
      approve.addEventListener("click", () => moderateReview(review.id, "approved"));
      actions.append(approve);
    }
    if (review.status !== "rejected") {
      const reject = document.createElement("button");
      reject.type = "button"; reject.className = "btn btn-outline";
      reject.textContent = "Reject";
      reject.addEventListener("click", () => moderateReview(review.id, "rejected"));
      actions.append(reject);
    }
    card.append(actions);
  }
  return card;
}
async function loadMyReviews(user) {
  if (!myReviews) return;
  myReviews.replaceChildren();
  const { data, error } = await supabase.from("reviews").select("id,display_name,service,rating,review_text,video_path,status,created_at").eq("author_id", user.id).order("created_at", {ascending:false});
  if (error) {
    myReviews.append(safeText("p","review-help","Your review history will appear here once the reviews database is enabled."));
    return;
  }
  myReviews.append(safeText("h4","","Your Submissions"));
  if (!data.length) myReviews.append(safeText("p","review-help","You have not submitted a review yet."));
  data.forEach(item => myReviews.append(reviewCard(item)));
}
async function loadAdminReviews(user) {
  if (!adminWorkspace || !adminReviewList) return;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") {
    adminWorkspace.hidden = true;
    return;
  }
  adminWorkspace.hidden = false;
  adminReviewList.replaceChildren();
  const { data, error } = await supabase.from("reviews").select("id,display_name,service,rating,review_text,video_path,status,created_at").order("created_at", {ascending:false});
  if (error) {
    adminReviewList.append(safeText("p","review-help","Unable to load reviews. Check the review database setup."));
    return;
  }
  if (!data.length) adminReviewList.append(safeText("p","review-help","There are no reviews yet."));
  data.forEach(item => adminReviewList.append(reviewCard(item, true)));
}
async function moderateReview(id, status) {
  const { error } = await supabase.from("reviews").update({status, moderated_at:new Date().toISOString()}).eq("id",id);
  if (error) {
    if (reviewStatus) reviewMessage(error.message,true);
    return;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (user) await loadAdminReviews(user);
}
if (reviewForm) {
  reviewForm.addEventListener("submit", async event => {
    event.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return reviewMessage("Please sign in again to submit your review.", true);
    const displayName = document.getElementById("reviewDisplayName").value.trim();
    const service = document.getElementById("reviewService").value;
    const rating = Number(document.getElementById("reviewRating").value);
    const reviewText = document.getElementById("reviewText").value.trim();
    const videoFile = document.getElementById("reviewVideo").files[0];
    if (!reviewText && !videoFile) return reviewMessage("Please add a written review or attach a video review.", true);
    if (videoFile && videoFile.size > 100 * 1024 * 1024) return reviewMessage("Your video must be 100 MB or smaller.", true);
    reviewSubmit.disabled = true;
    reviewMessage("Submitting your review...");
    try {
      let videoPath = null;
      if (videoFile) {
        const extension = (videoFile.name.split(".").pop() || "mp4").toLowerCase();
        videoPath = user.id + "/" + crypto.randomUUID() + "." + extension;
        const { error: uploadError } = await supabase.storage.from("review-videos").upload(videoPath, videoFile, {contentType:videoFile.type, upsert:false});
        if (uploadError) throw uploadError;
      }
      const { error } = await supabase.from("reviews").insert({
        author_id:user.id,
        display_name:displayName,
        service,
        rating,
        review_text:reviewText || null,
        video_path:videoPath
      });
      if (error) {
        if (videoPath) await supabase.storage.from("review-videos").remove([videoPath]);
        throw error;
      }
      reviewForm.reset();
      document.getElementById("reviewDisplayName").value = displayName;
      reviewMessage("Thank you. Your review has been submitted for approval.");
      await loadMyReviews(user);
    } catch (error) {
      reviewMessage(error.message || "We could not submit your review. Please try again.", true);
    } finally {
      reviewSubmit.disabled = false;
    }
  });
}

async function loadPublicReviews() {
  const container = document.getElementById("communityTestimonials");
  if (!container) return;
  const { data, error } = await supabase.from("reviews").select("display_name,service,rating,review_text,video_path").eq("status","approved").order("created_at",{ascending:false}).limit(12);
  if (error || !data?.length) return;
  data.forEach(review => {
    const card = document.createElement("article");
    card.className = "testimonial-card community-testimonial";
    const top = document.createElement("div");
    top.className = "testimonial-top";
    top.append(safeText("span","testimonial-quote-mark","“"),safeText("span","testimonial-label","AUTHOR TESTIMONIAL"));
    card.append(top);
    card.append(safeText("div","review-stars public-review-stars","★".repeat(Number(review.rating)) + "☆".repeat(5-Number(review.rating))));
    if (review.review_text) card.append(safeText("p","testimonial-quote",review.review_text));
    if (review.video_path) {
      const video = document.createElement("video");
      video.className = "public-review-video";
      video.controls = true;
      video.preload = "none";
      card.append(video);
      supabase.storage.from("review-videos").createSignedUrl(review.video_path, 3600)
        .then(({data}) => { if (data?.signedUrl) video.src = data.signedUrl; });
    }
    const author = document.createElement("div");
    author.className = "testimonial-author";
    author.append(safeText("div","author-monogram",(review.display_name || "A").slice(0,2).toUpperCase()));
    const details = document.createElement("div");
    details.className = "author-details";
    details.append(safeText("h3","",review.display_name || "Author"));
    details.append(safeText("span","", "Author"));
    details.append(safeText("small","",review.service || "AV Squad Studios"));
    author.append(details);
    card.append(author);
    container.append(card);
  });
}
loadPublicReviews();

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
