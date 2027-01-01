// =========================================================
// QELIX — app.js — Sistèm konplè (Firebase Auth + Realtime DB)
// Estrikti tankou WhatsApp : 4 onglè (Diskisyon / Stati / Apèl / Paramèt)
// =========================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged,
  updatePassword, reauthenticateWithCredential, EmailAuthProvider }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, set, get, onValue, push, update, serverTimestamp, onDisconnect }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// =====================================================================
//  METE KLE FIREBASE OU YO ISIT LA
// =====================================================================
const firebaseConfig = {
  apiKey: "AIzaSyA3PpzA6BFjZQyGSeXrSEVAtM2hFEQGmzU",
  authDomain: "qelix-6d016.firebaseapp.com",
  databaseURL: "https://qelix-6d016-default-rtdb.firebaseio.com",
  projectId: "qelix-6d016",
  storageBucket: "qelix-6d016.firebasestorage.app",
  messagingSenderId: "716162252972",
  appId: "1:716162252972:web:9fd865385d4d3f1bbfdf09",
  measurementId: "G-0TNBXDP1JJ"
};
// =====================================================================

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const APP_DOMAIN = "@qelix.app"; // email detèministik generasyon sou username
const STATUS_TTL = 24 * 3600 * 1000; // statu yo dire 24 èdtan

// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const avatarUrl = seed => `https://api.dicebear.com/7.x/bottts-neutral/svg?seed=${encodeURIComponent(seed)}&backgroundColor=0f1117&backgroundType=gradientLinear`;
const clean = u => (u || "").trim().toLowerCase().replace(/^@+/, "");
const chatId = (a, b) => [a, b].sort().join("_");
const fmtTime = ts => {
  if (!ts) return "";
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};
const fmtDayTime = ts => {
  if (!ts) return "";
  const d = new Date(ts), now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const hh = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (sameDay) return hh;
  return d.toLocaleDateString([], { day: "numeric", month: "short" }) + " " + hh;
};
const fmtDur = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

// Ti ikòn SVG pou lis yo (Lucide / Feather)
const IC = {
  play: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 4l14 8-14 8Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
  micSm: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg>',
  phoneSm: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  videoSm: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 13 5.22 4.13A.5.5 0 0 0 22 16.7V7.3a.5.5 0 0 0-.78-.42L16 11"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
  outCall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>',
  inCall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7 7 17"/><path d="M17 17H7V7"/></svg>',
  sendSm: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
};

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(t._to);
  t._to = setTimeout(() => t.classList.add("hidden"), 2600);
}
function copyText(txt, okMsg) {
  const done = () => toast(okMsg);
  if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
  else fallbackCopy(txt, done);
}
function fallbackCopy(txt, done) {
  const ta = document.createElement("textarea");
  ta.value = txt; document.body.appendChild(ta); ta.select();
  document.execCommand("copy"); ta.remove(); done();
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// =====================================================================
// SISTÈM LANG (Kreyòl / Français / English / Español)
// =====================================================================
const I18N = {
  kr: {
    auth_sub: "Kominikasyon futurist, an tan reyèl.",
    tab_qelix: "Kont Qelix", tab_login: "Konekte", tab_register: "Enskri",
    label_email: "Imèl kont ou a", label_password: "Modpas Qelix", label_confirm: "Konfime modpas",
    btn_auth: "Konekte ak Qelix",
    auth_note: "Pa gen nimewo telefòn. Sèlman yon @username ak yon modpas.",
    setup_title: "Pèsonalize pwofil ou",
    setup_sub: "Chwazi yon foto pwofil pou zanmi w yo ka wè ou.",
    setup_pick: "Chwazi foto nan galri", setup_continue: "Kontinye →",
    install: "Enstale", copy_uid: "Kopye", change_photo: "Chanje foto pwofil",
    rec_label: "Ap anrejistre…",
    search_by_name: "Chèche yon zanmi pa @username...",
    search_by_uid: "Antre UID 9 chif la...",
    hit_send: "Voye Mesaj",
    not_found: "Pa jwenn moun sa a.",
    is_you: "Se ou menm sa a",
    convo_empty_1: "Pa gen konvèsasyon ankò.",
    convo_empty_2: "Chèche yon zanmi pa @username oswa UID,",
    convo_empty_3: "oswa pataje lyen ou ak li.",
    suggestions: "Sijesyon · Itilizatè resan",
    link_copied: "Lyen ou kopye Pataje l pou zanmi w!",
    uid_copied: "UID ou kopye",
    typing: "ap ekri...",
    welcome: "Byenveni sou Qelix",
    err_short_user: "@username la dwe gen omwen 3 karaktè.",
    err_short_pass: "Modpas la dwe gen omwen 6 karaktè.",
    err_match: "Modpas yo pa matche.",
    err_email: "Antre yon imèl valab.",
    err_taken: "Kont sa a deja egziste. Konekte olye.",
    err_auth: "ID oswa modpas pa kòrèk.",
    installing: "Qelix ap enstale sou aparèy ou",
    installed: "Qelix enstale!",
    voice_msg: "Nòt vokal",
    err_mic: "Mikwo a pa disponib / pa otorize.",
    nav_chats: "Diskisyon", nav_status: "Stati", nav_calls: "Apèl", nav_settings: "Paramèt",
    recent_updates: "Mizajou resan",
    my_status: "Stati mwen",
    add_status: "Ajoute yon statu (foto oswa tèks)",
    status_hint: "Kisa w ap panse?",
    new_status: "Nouvo statu",
    from_gallery: "Galri",
    post: "Poste",
    status_posted: "Stati ou a poste",
    status_empty: "Pa gen statu pou kounye a. Poste youn oswa ajoute zanmi!",
    calls_empty: "Pa gen apèl ankò. Rele yon zanmi nan yon diskisyon.",
    audio_call: "Apèl odyo", video_call: "Apèl videyo",
    incoming_call: "Apèl antre",
    calling: "Ap kònen…",
    in_call: "Apèl an kou",
    call_rejected: "Apèl la refize",
    call_ended: "Apèl la fini",
    missed: "Manke",
    outgoing: "Soti", incoming: "Antre",
    set_language: "Lang", set_password: "Chanje modpas / Sekirite",
    set_notif: "Notifikasyon", set_share: "Pataje lyen pwofil mwen",
    set_logout: "Dekonekte",
    pw_title: "Chanje modpas", pw_current: "Modpas aktyèl la",
    pw_new: "Nouvo modpas", pw_confirm: "Konfime nouvo modpas la",
    pw_btn: "Mete ajou modpas la",
    pw_ok: "Modpas la chanje",
    pw_err: "Modpas yo pa matche oswa two kout.",
    pw_err_auth: "Modpas aktyèl la pa kòrèk.",
    pw_err_recent: "Sesyon twò ansyen — dekonekte/rekonekte epi eseye ankò.",
    notif_on: "Notifikasyon aktive", notif_off: "Notifikasyon dezaktive",
    new_msg: "Nouvo mesaj",
    msg_ph: "Ekri yon mesaj...",
    photo_updated: "Foto a mete ajou",
  },
  fr: {
    auth_sub: "Communication futuriste, en temps réel.",
    tab_qelix: "Compte Qelix", tab_login: "Connexion", tab_register: "Inscription",
    label_email: "Email de votre compte", label_password: "Mot de passe Qelix", label_confirm: "Confirmer le mot de passe",
    btn_auth: "Se connecter à Qelix",
    auth_note: "Pas de numéro de téléphone. Juste un compte et un mot de passe.",
    setup_title: "Personnalisez votre profil",
    setup_sub: "Choisissez une photo de profil pour que vos amis vous voient.",
    setup_pick: "Choisir une photo dans la galerie", setup_continue: "Continuer →",
    install: "Installer", copy_uid: "Copier", change_photo: "Changer la photo de profil",
    rec_label: "Enregistrement…",
    search_by_name: "Chercher un ami par @username...",
    search_by_uid: "Entrez l'UID à 9 chiffres...",
    hit_send: "Envoyer un message",
    not_found: "Personne introuvable.",
    is_you: "C'est vous",
    convo_empty_1: "Aucune conversation pour le moment.",
    convo_empty_2: "Cherchez un ami par @username ou par UID,",
    convo_empty_3: "ou partagez votre lien avec lui.",
    suggestions: "Suggestions · Utilisateurs récents",
    link_copied: "Lien copié Partagez-le avec vos amis !",
    uid_copied: "UID copié",
    typing: "est en train d'écrire...",
    welcome: "Bienvenue sur Qelix",
    err_short_user: "Le @username doit avoir au moins 3 caractères.",
    err_short_pass: "Le mot de passe doit avoir au moins 6 caractères.",
    err_match: "Les mots de passe ne correspondent pas.",
    err_email: "Entrez un email valide.",
    err_taken: "Ce compte existe déjà. Connectez-vous plutôt.",
    err_auth: "Identifiant ou mot de passe incorrect.",
    installing: "Qelix s'installe sur votre appareil",
    installed: "Qelix installé !",
    voice_msg: "Note vocale",
    err_mic: "Microphone indisponible / non autorisé.",
    nav_chats: "Discussions", nav_status: "Statuts", nav_calls: "Appels", nav_settings: "Paramètres",
    recent_updates: "Mises à jour récentes",
    my_status: "Mon statut",
    add_status: "Ajouter un statut (photo ou texte)",
    status_hint: "Qu'est-ce que tu penses ?",
    new_status: "Nouveau statut",
    from_gallery: "Galerie",
    post: "Publier",
    status_posted: "Statut publié",
    status_empty: "Aucun statut pour le moment. Publiez-en un ou ajoutez des amis !",
    calls_empty: "Aucun appel pour le moment. Appelez un ami depuis une discussion.",
    audio_call: "Appel audio", video_call: "Appel vidéo",
    incoming_call: "Appel entrant",
    calling: "Sonnerie…",
    in_call: "Appel en cours",
    call_rejected: "Appel refusé",
    call_ended: "Appel terminé",
    missed: "Manqué",
    outgoing: "Sortant", incoming: "Entrant",
    set_language: "Langue", set_password: "Changer le mot de passe / Sécurité",
    set_notif: "Notifications", set_share: "Partager mon lien de profil",
    set_logout: "Se déconnecter",
    pw_title: "Changer le mot de passe", pw_current: "Mot de passe actuel",
    pw_new: "Nouveau mot de passe", pw_confirm: "Confirmer le nouveau mot de passe",
    pw_btn: "Mettre à jour le mot de passe",
    pw_ok: "Mot de passe changé",
    pw_err: "Les mots de passe ne correspondent pas ou sont trop courts.",
    pw_err_auth: "Le mot de passe actuel est incorrect.",
    pw_err_recent: "Session trop ancienne — reconnectez-vous puis réessayez.",
    notif_on: "Notifications activées", notif_off: "Notifications désactivées",
    new_msg: "Nouveau message",
    msg_ph: "Écrire un message...",
    photo_updated: "Photo mise à jour",
  },
  en: {
    auth_sub: "Futuristic communication, in real time.",
    tab_qelix: "Qelix Account", tab_login: "Sign in", tab_register: "Sign up",
    label_email: "Your account email", label_password: "Qelix password", label_confirm: "Confirm password",
    btn_auth: "Sign in to Qelix",
    auth_note: "No phone number. Just an account and a password.",
    setup_title: "Customize your profile",
    setup_sub: "Choose a profile photo so friends can see you.",
    setup_pick: "Choose photo from gallery", setup_continue: "Continue →",
    install: "Install", copy_uid: "Copy", change_photo: "Change profile photo",
    rec_label: "Recording…",
    search_by_name: "Search a friend by @username...",
    search_by_uid: "Enter the 9-digit UID...",
    hit_send: "Send Message",
    not_found: "No such person found.",
    is_you: "That's you",
    convo_empty_1: "No conversations yet.",
    convo_empty_2: "Search a friend by @username or UID,",
    convo_empty_3: "or share your link with them.",
    suggestions: "Suggestions · Recent users",
    link_copied: "Link copied Share it with friends!",
    uid_copied: "UID copied",
    typing: "is typing...",
    welcome: "Welcome to Qelix",
    err_short_user: "@username must be at least 3 characters.",
    err_short_pass: "Password must be at least 6 characters.",
    err_match: "Passwords do not match.",
    err_email: "Enter a valid email.",
    err_taken: "This account already exists. Sign in instead.",
    err_auth: "Wrong credentials.",
    installing: "Qelix is installing on your device",
    installed: "Qelix installed!",
    voice_msg: "Voice message",
    err_mic: "Microphone unavailable / not allowed.",
    nav_chats: "Chats", nav_status: "Status", nav_calls: "Calls", nav_settings: "Settings",
    recent_updates: "Recent updates",
    my_status: "My status",
    add_status: "Add a status (photo or text)",
    status_hint: "What's on your mind?",
    new_status: "New status",
    from_gallery: "Gallery",
    post: "Post",
    status_posted: "Status posted",
    status_empty: "No status right now. Post one or add friends!",
    calls_empty: "No calls yet. Call a friend from a chat.",
    audio_call: "Audio call", video_call: "Video call",
    incoming_call: "Incoming call",
    calling: "Ringing…",
    in_call: "Call in progress",
    call_rejected: "Call declined",
    call_ended: "Call ended",
    missed: "Missed",
    outgoing: "Outgoing", incoming: "Incoming",
    set_language: "Language", set_password: "Change password / Security",
    set_notif: "Notifications", set_share: "Share my profile link",
    set_logout: "Log out",
    pw_title: "Change password", pw_current: "Current password",
    pw_new: "New password", pw_confirm: "Confirm new password",
    pw_btn: "Update password",
    pw_ok: "Password changed",
    pw_err: "Passwords do not match or are too short.",
    pw_err_auth: "Current password is incorrect.",
    pw_err_recent: "Session too old — log out/in and try again.",
    notif_on: "Notifications enabled", notif_off: "Notifications disabled",
    new_msg: "New message",
    msg_ph: "Type a message...",
    photo_updated: "Photo updated",
  },
  es: {
    auth_sub: "Comunicación futurista, en tiempo real.",
    tab_qelix: "Cuenta Qelix", tab_login: "Entrar", tab_register: "Registrarse",
    label_email: "Email de tu cuenta", label_password: "Contraseña Qelix", label_confirm: "Confirmar contraseña",
    btn_auth: "Entrar a Qelix",
    auth_note: "Sin número de teléfono. Solo una cuenta y una contraseña.",
    setup_title: "Personaliza tu perfil",
    setup_sub: "Elige una foto de perfil para que tus amigos te vean.",
    setup_pick: "Elegir foto de la galería", setup_continue: "Continuar →",
    install: "Instalar", copy_uid: "Copiar", change_photo: "Cambiar foto de perfil",
    rec_label: "Grabando…",
    search_by_name: "Busca un amigo por @username...",
    search_by_uid: "Ingresa el UID de 9 dígitos...",
    hit_send: "Enviar mensaje",
    not_found: "Persona no encontrada.",
    is_you: "Eres tú",
    convo_empty_1: "Aún no hay conversaciones.",
    convo_empty_2: "Busca un amigo por @username o UID,",
    convo_empty_3: "o comparte tu enlace con él.",
    suggestions: "Sugerencias · Usuarios recientes",
    link_copied: "¡Enlace copiado Compártelo con tus amigos!",
    uid_copied: "UID copiado",
    typing: "está escribiendo...",
    welcome: "Bienvenido a Qelix",
    err_short_user: "El @username debe tener al menos 3 caracteres.",
    err_short_pass: "La contraseña debe tener al menos 6 caracteres.",
    err_match: "Las contraseñas no coinciden.",
    err_email: "Introduce un email válido.",
    err_taken: "Esta cuenta ya existe. Entra en su lugar.",
    err_auth: "Credenciales incorrectas.",
    installing: "Qelix se está instalando en tu dispositivo",
    installed: "¡Qelix instalado!",
    voice_msg: "Nota de voz",
    err_mic: "Micrófono no disponible / no autorizado.",
    nav_chats: "Chats", nav_status: "Estados", nav_calls: "Llamadas", nav_settings: "Ajustes",
    recent_updates: "Actualizaciones recientes",
    my_status: "Mi estado",
    add_status: "Añadir un estado (foto o texto)",
    status_hint: "¿En qué piensas?",
    new_status: "Nuevo estado",
    from_gallery: "Galería",
    post: "Publicar",
    status_posted: "¡Estado publicado!",
    status_empty: "Sin estados ahora. ¡Publica uno o añade amigos!",
    calls_empty: "Sin llamadas aún. Llama a un amigo desde un chat.",
    audio_call: "Llamada de audio", video_call: "Videollamada",
    incoming_call: "Llamada entrante",
    calling: "Llamando…",
    in_call: "Llamada en curso",
    call_rejected: "Llamada rechazada",
    call_ended: "Llamada finalizada",
    missed: "Perdida",
    outgoing: "Saliente", incoming: "Entrante",
    set_language: "Idioma", set_password: "Cambiar contraseña / Seguridad",
    set_notif: "Notificaciones", set_share: "Compartir mi enlace de perfil",
    set_logout: "Cerrar sesión",
    pw_title: "Cambiar contraseña", pw_current: "Contraseña actual",
    pw_new: "Nueva contraseña", pw_confirm: "Confirmar nueva contraseña",
    pw_btn: "Actualizar contraseña",
    pw_ok: "¡Contraseña cambiada!",
    pw_err: "Las contraseñas no coinciden o son muy cortas.",
    pw_err_auth: "La contraseña actual es incorrecta.",
    pw_err_recent: "Sesión muy antigua — reconéctate e inténtalo de nuevo.",
    notif_on: "Notificaciones activadas", notif_off: "Notificaciones desactivadas",
    new_msg: "Nuevo mensaje",
    msg_ph: "Escribe un mensaje...",
    photo_updated: "¡Foto actualizada!",
  }
};
let LANG = localStorage.getItem("qelix-lang") || "kr";
const t = k => (I18N[LANG] && I18N[LANG][k]) || I18N.kr[k] || k;

function applyLang() {
  document.documentElement.lang = LANG;
  $("lang-select").value = LANG;
  $("set-lang").value = LANG;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  $("search-input").placeholder = searchMode === "uid" ? t("search_by_uid") : t("search_by_name");
  $("msg-input").placeholder = t("msg_ph");
  $("status-text-preview").dataset.ph = t("status_hint");
  swapTab();
  renderConvoList();
  renderStatusList();
  renderMyStatusRow();
  loadCallLog();
  if (activeCall) $("call-state").textContent = activeCall.status === "active" ? t("in_call") : t("calling");
}
$("lang-select").addEventListener("change", e => {
  LANG = e.target.value;
  localStorage.setItem("qelix-lang", LANG);
  applyLang();
});
$("set-lang").addEventListener("change", e => {
  LANG = e.target.value;
  localStorage.setItem("qelix-lang", LANG);
  applyLang();
});

// =====================================================================
// 3 FASON POU KONEKTE/ENSKRI : Qelix (@username) | Google | Facebook
// =====================================================================
let isRegister = false;
let provider = "qelix"; // "qelix" | "google" | "facebook"

$("tab-login").onclick = () => { isRegister = false; swapTab(); };
$("tab-register").onclick = () => { isRegister = true; swapTab(); };
$("tab-qelix").onclick = () => setProvider("qelix");
$("tab-google").onclick = () => setProvider("google");
$("tab-facebook").onclick = () => setProvider("facebook");

function setProvider(p) {
  provider = p;
  ["qelix", "google", "facebook"].forEach(x => $("tab-" + x).classList.toggle("active", x === p));
  $("group-username").classList.toggle("hidden", p !== "qelix");
  $("group-email").classList.toggle("hidden", p === "qelix");
  swapTab();
}
function swapTab() {
  $("tab-login").classList.toggle("active", !isRegister);
  $("tab-register").classList.toggle("active", isRegister);
  $("group-confirm").classList.toggle("hidden", !isRegister);
  $("auth-btn").textContent = isRegister
    ? (LANG === "fr" ? "Créer mon compte Qelix" : LANG === "en" ? "Create my Qelix account" : LANG === "es" ? "Crear mi cuenta Qelix" : "Kreye kont Qelix mwen")
    : t("btn_auth");
  $("auth-error").textContent = "";
}
swapTab();

// ----- UID 9 CHIF inik -----
async function generateUid() {
  for (let i = 0; i < 20; i++) {
    const pin = Math.floor(100000000 + Math.random() * 900000000).toString();
    const snap = await get(ref(db, "pins/" + pin));
    if (!snap.exists()) return pin;
  }
  return Date.now().toString().slice(-9);
}

$("auth-btn").onclick = async () => {
  const err = $("auth-error");
  err.textContent = "";
  const pass = $("auth-password").value;

  let username, email;
  if (provider === "qelix") {
    username = clean($("auth-username").value);
    if (!username || username.length < 3) return err.textContent = t("err_short_user");
    email = username + APP_DOMAIN;
  } else {
    email = ($("auth-email").value || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err.textContent = t("err_email");
    username = clean(email.split("@")[0]).replace(/[^a-z0-9_]/g, "") || "user";
  }
  if (pass.length < 6) return err.textContent = t("err_short_pass");
  if (isRegister && pass !== $("auth-confirm").value) return err.textContent = t("err_match");

  const btn = $("auth-btn");
  btn.disabled = true;
  try {
    if (isRegister) {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      const uid9 = await generateUid();
      const uname = provider === "qelix" ? username : username + "_" + uid9.slice(-4);
      await set(ref(db, "users/" + cred.user.uid), {
        username: uname, uid9, createdAt: serverTimestamp(), email, provider
      });
      await set(ref(db, "usernames/" + uname), cred.user.uid);
      await set(ref(db, "pins/" + uid9), cred.user.uid);
      await set(ref(db, "recentUsers/" + cred.user.uid), Date.now()); // pou lis sijesyon
      toast(t("welcome") + ", @" + uname + "");
    } else {
      await signInWithEmailAndPassword(auth, email, pass);
    }
  } catch (e) {
    err.textContent =
      e.code === "auth/email-already-in-use" ? t("err_taken") :
      e.code === "auth/invalid-credential" || e.code === "auth/wrong-password" || e.code === "auth/user-not-found"
        ? t("err_auth") :
      e.code === "auth/too-many-requests" ? "Twòp tantativ. Eseye ankò pi ta." :
      "Erè: " + e.message;
  } finally { btn.disabled = false; }
};

// =====================================================================
// PREZANS (Online / Offline)
// =====================================================================
let connListener = null;
function setupPresence(uid) {
  if (connListener) connListener();
  // remete "anliy" chak fwa entènèt la tounen
  connListener = onValue(ref(db, ".info/connected"), snap => {
    if (!snap.val()) return;
    const stRef = ref(db, "status/" + uid);
    const show = P_("online");
    onDisconnect(stRef).set(show ? { online: false, lastSeen: serverTimestamp() } : { online: false });
    set(stRef, { online: show });
  });
}
let peerPresence = null, peerTyping = false;
function paintPeerLine() {
  const p = peerPresence;
  $("peer-typing").textContent = peerTyping ? t("typing")
    : p && p.online ? "Anliy"
    : p && p.lastSeen ? "Dènye fwa: " + fmtDayTime(p.lastSeen) : "";
}
function watchPresence(uid, dotEl) {
  onValue(ref(db, "status/" + uid), snap => {
    const online = !!(snap.val() && snap.val().online);
    dotEl && dotEl.classList.toggle("online", online);
  });
}

let me = null;          // { uid, username, uid9, photo }
let currentPeer = null;
let typingTimer = null;
let msgListener = null, typingListener = null, peerStatusListener = null, convoListener = null;

// =====================================================================
// CHAJMAN SESYON + SETUP PWOFIL + LYEN PWOFIL
// =====================================================================
onAuthStateChanged(auth, async user => {
  if (!user) {
    me = null;
    if (convoListener) { convoListener(); convoListener = null; }
    if (callReqListener) { callReqListener(); callReqListener = null; }
    showAuth();
    return;
  }

  let username = clean((user.email || "user").replace(APP_DOMAIN, "").split("@")[0]);
  let uid9 = null, photo = null;
  try {
    const snap = await get(ref(db, "users/" + user.uid));
    if (snap.exists()) {
      const v = snap.val();
      username = v.username || username;
      uid9 = v.uid9 || null;
      photo = v.photo || null;
      if (!uid9) {
        uid9 = await generateUid();
        await update(ref(db, "users/" + user.uid), { uid9 });
        await set(ref(db, "pins/" + uid9), user.uid);
      }
    } else {
      uid9 = await generateUid();
      await set(ref(db, "users/" + user.uid), { username, uid9, createdAt: serverTimestamp(), email: user.email });
      await set(ref(db, "usernames/" + username), user.uid);
      await set(ref(db, "pins/" + uid9), user.uid);
      await set(ref(db, "recentUsers/" + user.uid), Date.now());
    }
    await set(ref(db, "recentUsers/" + user.uid), Date.now());
  } catch (e) { console.warn(e); }

  me = { uid: user.uid, username, uid9, photo };
  me.name = (await get(ref(db, "users/" + user.uid + "/name")).catch(() => null))?.val() || "";
  setupPresence(me.uid);

  if (!photo) showSetup();
  else showChat();

  // Lyen pwofil : ?user=username → ouvri konvèsasyon dirèkteman
  const params = new URLSearchParams(location.search);
  const target = clean(params.get("user"));
  if (target && target !== me.username && photo) {
    const uid = await uidFromUsername(target);
    if (uid) openConversation({ uid, username: target });
    else toast("@" + target + " — " + t("not_found"));
  }
});

// ----- Kad lò ak zèl pou premye moun ki enskri a -----
let VIPS = new Set();
const WINGS = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9Ii0xMDAgLTEwMCAyMDAgMjAwIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImciIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4MT0iMCIgeTE9Ii04MCIgeDI9IjAiIHkyPSI2NSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjRkZGNkMyIi8+PHN0b3Agb2Zmc2V0PSIuNDUiIHN0b3AtY29sb3I9IiNGNUM1NDIiLz48c3RvcCBvZmZzZXQ9Ii43NSIgc3RvcC1jb2xvcj0iI0I4ODYwQiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iI0ZGRTA4QSIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxnIGZpbGw9InVybCgjZykiIHN0cm9rZT0iIzdBNTIwMCIgc3Ryb2tlLXdpZHRoPSIxIj48cGF0aCBkPSJNLTQ2LTE0IEMtNTgtMzQtNzYtNDYtOTktNTAgQy05Mi0zNi04MC0yOC02Ni0yNCBDLTU4LTIwLTUyLTE2LTQ2LThaIi8+PHBhdGggZD0iTS00OS00IEMtNjQtMTgtODAtMjQtOTctMjQgQy04OC0xMy03Ni04LTY0LTcgQy01OC01LTUzLTItNDkgMloiLz48cGF0aCBkPSJNLTUwIDggQy02NCAwLTc4LTItOTIgMSBDLTgzIDEwLTcyIDEyLTYyIDExIEMtNTcgMTItNTMgMTMtNDggMTZaIi8+PHBhdGggZD0iTS00NiAyMCBDLTU4IDE3LTcwIDE4LTgxIDI0IEMtNzIgMzAtNjIgMzAtNTQgMjcgQy00OSAyNy00NCAyOC00MCAzMVoiLz48ZyB0cmFuc2Zvcm09InNjYWxlKC0xIDEpIj48cGF0aCBkPSJNLTQ2LTE0IEMtNTgtMzQtNzYtNDYtOTktNTAgQy05Mi0zNi04MC0yOC02Ni0yNCBDLTU4LTIwLTUyLTE2LTQ2LThaIi8+PHBhdGggZD0iTS00OS00IEMtNjQtMTgtODAtMjQtOTctMjQgQy04OC0xMy03Ni04LTY0LTcgQy01OC01LTUzLTItNDkgMloiLz48cGF0aCBkPSJNLTUwIDggQy02NCAwLTc4LTItOTIgMSBDLTgzIDEwLTcyIDEyLTYyIDExIEMtNTcgMTItNTMgMTMtNDggMTZaIi8+PHBhdGggZD0iTS00NiAyMCBDLTU4IDE3LTcwIDE4LTgxIDI0IEMtNzIgMzAtNjIgMzAtNTQgMjcgQy00OSAyNy00NCAyOC00MCAzMVoiLz48L2c+PHBhdGggZD0iTS0yNC01MiBMLTI4LTc4IEwtMTItNjYgTDAtODYgTDEyLTY2IEwyOC03OCBMMjQtNTIgUTAtNjAtMjQtNTJaIi8+PHBhdGggZD0iTS0xMiA1MyBMMCA3MCBMMTIgNTNaIi8+PC9nPjxjaXJjbGUgcj0iNTIiIGZpbGw9Im5vbmUiIHN0cm9rZT0idXJsKCNnKSIgc3Ryb2tlLXdpZHRoPSI3Ii8+PGNpcmNsZSByPSI1NiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjN0E1MjAwIi8+PGNpcmNsZSBjeT0iLTY2IiByPSIzLjUwMCIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==";
function paintVip() {
  document.querySelectorAll("img[data-uid]").forEach(img => {
    const on = VIPS.has(img.dataset.uid);
    let box = img.parentElement;
    if (!box.classList.contains("vip")) {
      if (!on) return;
      box = document.createElement("span");
      box.className = "vip";
      img.replaceWith(box);
      const w = new Image();
      w.src = WINGS; w.alt = ""; w.className = "vip-wings";
      box.append(img, w);
    }
    box.classList.toggle("on", on);
  });
}
new MutationObserver(paintVip).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-uid"] });
async function loadFounder() {
  // Sèlman 3 premye moun ki enskri apati 31 desanm 2026 gen kad lò a
  try {
    const list = [], from = Date.parse("2026-12-31T00:00:00-05:00");
    (await get(ref(db, "users"))).forEach(ch => {
      const ts = ch.val().createdAt;
      if (ts >= from) list.push({ uid: ch.key, ts });
    });
    VIPS = new Set(list.sort((x, y) => x.ts - y.ts).slice(0, 3).map(x => x.uid));
  } catch (e) { console.warn(e); }
  paintVip();
}

function showAuth() {
  $("auth-view").classList.remove("hidden");
  $("chat-view").classList.add("hidden");
  $("setup-view").classList.add("hidden");
  applyLang();
}
function showSetup() {
  $("auth-view").classList.add("hidden");
  $("setup-view").classList.remove("hidden");
  $("setup-preview").src = avatarUrl(me.username);
  $("setup-fallback").style.display = "none";
}
function showChat() {
  $("auth-view").classList.add("hidden");
  $("setup-view").classList.add("hidden");
  $("chat-view").classList.remove("hidden");
  $("me-name").textContent = me.name || "@" + me.username;
  $("me-avatar").src = me.photo || avatarUrl(me.username);
  $("me-avatar").dataset.uid = me.uid;
  $("my-status-avatar").dataset.uid = me.uid;
  loadFounder();
  startSettings();
  watchPresence(me.uid, $("me-status"));
  fillSettings();
  loadConversations();
  loadSuggestions();
  watchIncomingCalls();
  applyLang();
}

// ----- Foto konprese an Base64 -----
function fileToBase64(file, maxSize = 480, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ----- SETUP pwofil -----
let setupPhotoData = null;
$("setup-pick-btn").onclick = () => $("setup-photo").click();
$("setup-photo").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  setupPhotoData = await fileToBase64(file);
  $("setup-preview").src = setupPhotoData;
  $("setup-fallback").style.display = "none";
});
$("setup-continue").onclick = async () => {
  if (setupPhotoData) {
    await update(ref(db, "users/" + me.uid), { photo: setupPhotoData });
    me.photo = setupPhotoData;
  }
  showChat();
};

// ----- Lyen pwofil -----
$("copy-link-btn").onclick = () =>
  copyText(location.origin + location.pathname + "?user=" + me.username, t("link_copied"));

// =====================================================================
// RECHÈCH — pa @username OUBYEN pa UID
// =====================================================================
let searchMode = "name"; // "name" | "uid"
async function uidFromUsername(u) {
  const snap = await get(ref(db, "usernames/" + u));
  return snap.exists() ? snap.val() : null;
}
async function userFromPin(pin) {
  const snap = await get(ref(db, "pins/" + pin));
  return snap.exists() ? snap.val() : null;
}

$("search-mode-btn").onclick = () => {
  searchMode = searchMode === "name" ? "uid" : "name";
  $("search-mode-btn").textContent = searchMode === "uid" ? "#" : "@";
  const inp = $("search-input");
  inp.value = "";
  if (searchMode === "uid") {
    inp.setAttribute("inputmode", "numeric");
    inp.setAttribute("pattern", "[0-9]*");
    inp.setAttribute("maxlength", "9");
  } else {
    inp.removeAttribute("inputmode");
    inp.removeAttribute("pattern");
    inp.removeAttribute("maxlength");
  }
  applyLang();
};

let searchDebounce;
$("search-input").addEventListener("input", e => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => searchUsers(e.target.value), 300);
});

async function searchUsers(qRaw) {
  const box = $("search-results");
  const q = searchMode === "uid" ? (qRaw || "").replace(/\D/g, "").slice(0, 9) : clean(qRaw);
  if (searchMode === "name" && q.length < 2) { box.classList.remove("open"); box.innerHTML = ""; return; }
  if (searchMode === "uid" && q.length < 9) { box.classList.remove("open"); box.innerHTML = ""; return; }

  let uid = null, uname = null;
  if (searchMode === "name") {
    uid = await uidFromUsername(q);
    uname = q;
  } else {
    uid = await userFromPin(q);
    if (uid) {
      const s = await get(ref(db, "users/" + uid));
      uname = s.exists() ? s.val().username : null;
    }
  }

  box.innerHTML = "";
  if (!uid || !uname) {
    box.innerHTML = `<div class="result-item" style="cursor:default;color:var(--text-dim)">${t("not_found")}</div>`;
  } else if (uid === me.uid) {
    box.innerHTML = `<div class="result-item" style="cursor:default;color:var(--text-dim)">${t("is_you")}</div>`;
  } else {
    box.appendChild(await buildProfileCard(uid, uname));
  }
  box.classList.add("open");
}

async function buildProfileCard(uid, uname) {
  const card = document.createElement("div");
  card.className = "profile-hit";
  const uSnap = await get(ref(db, "users/" + uid));
  const udata = uSnap.val() || {};
  const photo = udata.photo || avatarUrl(uname);
  const uid9 = udata.uid9 || "--------";
  card.innerHTML = `
    <div class="avatar-wrap">
      <img data-uid="${uid}" class="avatar" src="${escapeHtml(photo)}"/><span class="presence" data-p="${uid}"></span>
    </div>
    <div class="hit-name">@${escapeHtml(uname)}</div>
    <div class="hit-uid">UID · ${uid9}</div>
    <button class="hit-send-btn">${IC.sendSm} ${t("hit_send")}</button>`;
  card.querySelector(".hit-send-btn").onclick = () => {
    $("search-results").classList.remove("open");
    $("search-input").value = "";
    openConversation({ uid, username: uname });
  };
  watchPresence(uid, card.querySelector(".presence"));
  return card;
}
document.addEventListener("click", e => {
  if (!e.target.closest(".search-bar") && !e.target.closest(".search-results") && !e.target.closest(".search-row"))
    $("search-results").classList.remove("open");
});

// =====================================================================
// LIS KONVÈSASYON + SUGGESTIONS
// =====================================================================
let CONVOS = [];
function loadConversations() {
  if (convoListener) convoListener();
  convoListener = onValue(ref(db, "userChats/" + me.uid), async snap => {
    const data = snap.val();
    CONVOS = [];
    if (data) {
      const entries = Object.entries(data).sort((a, b) => (b[1].lastTs || 0) - (a[1].lastTs || 0));
      for (const [uid, info] of entries) {
        const uSnap = await get(ref(db, "users/" + uid));
        const udata = uSnap.val() || {};
        CONVOS.push({ uid, username: info.username, lastMsg: info.lastMsg, lastTs: info.lastTs, lastVoice: info.lastVoice, lastFrom: info.lastFrom, lastDur: info.lastDur, name: udata.name, photo: udata.photo });
      }
    }
    renderConvoList();
  });
}

const TICK1 = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
const TICK2 = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/></svg>';
let tickListeners = [];
function listTime(ts) {
  if (!ts) return "";
  const d = new Date(ts), y = new Date();
  if (d.toDateString() === y.toDateString()) return fmtTime(ts);
  y.setDate(y.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return ({ kr: "Yè", fr: "Hier", en: "Yesterday", es: "Ayer" })[LANG];
  return d.toLocaleDateString("fr-FR");
}

function renderConvoList() {
  tickListeners.forEach(u => u()); tickListeners = [];
  if (!me) return;
  const list = $("convo-list");
  list.innerHTML = "";
  if (!CONVOS.length) {
    list.innerHTML = `<div class="empty-state"><span class="big-emoji">${svgI('<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>')}</span>
      ${t("convo_empty_1")}<br/>${t("convo_empty_2")}<br/>${t("convo_empty_3")}</div>`;
    return;
  }
  for (const c of CONVOS) {
    if (isBlocked(c.uid)) continue;
    const row = document.createElement("div");
    row.className = "convo-item";
    const last = c.lastVoice
      ? `${IC.micSm}<span>${t("voice_msg")}${c.lastDur ? " (" + escapeHtml(c.lastDur) + ")" : ""}</span>`
      : `<span>${escapeHtml(c.lastMsg || "")}</span>`;
    row.innerHTML = `
      <div class="avatar-wrap"><img data-uid="${c.uid}" class="avatar" src="${escapeHtml(c.photo || avatarUrl(c.username))}"/>
        <span class="presence" data-p="${c.uid}"></span></div>
      <div class="convo-info">
        <div class="convo-top"><div class="convo-name">${escapeHtml(c.name || "@" + c.username)}</div>
          <div class="convo-time">${listTime(c.lastTs)}</div></div>
        <div class="convo-last">${c.lastFrom === me.uid ? `<span class="tick">${TICK1}</span>` : ""}${last}</div>
      </div>`;
    row.onclick = () => openConversation({ uid: c.uid, username: c.username });
    row.querySelector(".avatar-wrap").onclick = e => { e.stopPropagation(); openProfile(c.uid, c.username); };
    list.appendChild(row);
    watchPresence(c.uid, row.querySelector(".presence"));
    const tick = row.querySelector(".tick");
    if (tick && P_("receipts")) tickListeners.push(onValue(ref(db, "reads/" + chatId(me.uid, c.uid) + "/" + c.uid), sn => {
      const seen = (sn.val() || 0) >= c.lastTs;
      tick.innerHTML = seen ? TICK2 : TICK1;
      tick.classList.toggle("seen", seen);
    }));
  }
}

// ----- Suggestions : itilizatè resan -----
async function loadSuggestions() {
  const wrap = $("suggest-wrap"), listEl = $("suggest-list");
  try {
    const snap = await get(ref(db, "recentUsers"));
    if (!snap.exists()) { wrap.classList.add("hidden"); return; }
    const arr = Object.entries(snap.val())
      .sort((a, b) => b[1] - a[1])
      .map(([uid]) => uid)
      .filter(uid => uid !== me.uid && !isBlocked(uid))
      .slice(0, 12);
    if (!arr.length) { wrap.classList.add("hidden"); return; }
    listEl.innerHTML = "";
    for (const uid of arr) {
      const u = await get(ref(db, "users/" + uid));
      if (!u.exists()) continue;
      const d = u.val();
      const card = document.createElement("div");
      card.className = "suggest-card";
      card.innerHTML = `
        <div class="avatar-wrap"><img data-uid="${uid}" class="avatar" src="${escapeHtml(d.photo || avatarUrl(d.username))}"/>
          <span class="presence"></span></div>
        <div class="suggest-name">${escapeHtml(d.name || "@" + d.username)}</div>
        <div class="suggest-uid">${d.uid9 || ""}</div>
        <button class="suggest-msg-btn">${IC.sendSm} ${t("hit_send").split(" ")[0]}</button>`;
      card.querySelector(".suggest-msg-btn").onclick = e => {
        e.stopPropagation();
        openConversation({ uid, username: d.username });
      };
      card.onclick = () => openConversation({ uid, username: d.username });
      card.querySelector(".avatar-wrap").onclick = e => { e.stopPropagation(); openProfile(uid, d.username); };
      listEl.appendChild(card);
      watchPresence(uid, card.querySelector(".presence"));
    }
    wrap.classList.remove("hidden");
  } catch (e) { console.warn(e); }
}

// =====================================================================
// OUVRI YON KONVÈSASYON
// =====================================================================
function openConversation(peer) {
  currentPeer = peer;
  $("msg-input").value = P_("drafts") ? localStorage.getItem("qelix-draft-" + peer.uid) || "" : "";
  watchReads(peer);
  $("peer-avatar").dataset.uid = peer.uid;
  $("messages").classList.remove("hidden");
  $("rec-bar").classList.add("hidden");
  get(ref(db, "users/" + peer.uid)).then(s => {
    const v = s.val() || {};
    $("peer-name").textContent = v.name || "@" + peer.username;
    $("peer-avatar").src = v.photo || avatarUrl(peer.username);
  });
  peerPresence = null; peerTyping = false;
  paintPeerLine();

  const cid = chatId(me.uid, peer.uid);
  const msgsRef = ref(db, "messages/" + cid);

  update(ref(db, "userChats/" + me.uid + "/" + peer.uid), { username: peer.username });
  get(ref(db, "users/" + peer.uid + "/username")).then(s => {
    update(ref(db, "userChats/" + peer.uid + "/" + me.uid), { username: s.val() || me.username });
  });

  if (msgListener) msgListener();
  if (typingListener) typingListener();
  if (peerStatusListener) peerStatusListener();

  const scroll = $("msg-scroll");
  scroll.innerHTML = "";
  let lastKey = null, lastSeenTs = null;
  msgListener = onValue(msgsRef, snap => {
    scroll.innerHTML = "";
    let newest = null;
    snap.forEach(child => { newest = child.val(); scroll.appendChild(renderBubble(child.val())); });
    scroll.scrollTop = scroll.scrollHeight;
    paintReads();
    if (newest && newest.from === peer.uid) {
      if (lastSeenTs !== null && newest.ts > lastSeenTs && !quiet()) { if (P_("soundIn")) beep([660, 880]); buzz(120); }
      markRead(newest.ts);
    }
    lastSeenTs = newest ? newest.ts : 0;
    // Notifikasyon navigatè si onglè a pa vizib
    if (newest && newest.from === peer.uid && newest.ts && newest.ts !== lastKey && document.hidden) {
      lastKey = newest.ts;
      notifyBrowser("@" + peer.username, newest.type === "voice" ? t("voice_msg") : newest.text);
    }
  });

  typingListener = onValue(ref(db, "typing/" + cid + "/" + peer.uid), snap => {
    const typing = !!snap.val();
    $("typing-indicator").classList.toggle("hidden", !typing);
    peerTyping = typing;
    paintPeerLine();
    if (typing) scroll.scrollTop = scroll.scrollHeight;
  });

  peerStatusListener = onValue(ref(db, "status/" + peer.uid), snap => {
    peerPresence = snap.val();
    $("peer-status").classList.toggle("online", !!(peerPresence && peerPresence.online));
    paintPeerLine();
  });

  $("msg-input").focus();
}

function notifyBrowser(title, body) {
  if (!notifOn() || quiet() || !("Notification" in window)) return;
  if (!P_("preview")) body = t("new_msg");
  if (Notification.permission === "granted") new Notification("Qelix · " + title, { body: String(body || "").slice(0, 120) });
}

function renderBubble(m) {
  const mine = m.from === me.uid;
  const div = document.createElement("div");
  div.className = "bubble " + (mine ? "mine" : "theirs");
  div.dataset.ts = m.ts;
  if (m.type === "voice" && m.audio) {
    div.classList.add("voice");
    const bars = Array.from({ length: 14 }, () => "<i></i>").join("");
    div.innerHTML = `
      <button class="voice-play">${IC.play}</button>
      <div class="voice-bars" style="display:none">${bars}</div>
      <span class="voice-dur">${escapeHtml(m.dur || "0:01")}</span>
      <span class="bubble-time">${fmtTime(m.ts)}</span>`;
    const btn = div.querySelector(".voice-play");
    const barsEl = div.querySelector(".voice-bars");
    let audio = null;
    btn.onclick = () => {
      if (audio && !audio.paused) { audio.pause(); btn.innerHTML = IC.play; barsEl.style.display = "none"; audio = null; return; }
      audio = new Audio(m.audio);
      audio.playbackRate = +P_("speed");
      btn.innerHTML = IC.pause; barsEl.style.display = "flex";
      audio.onended = audio.onpause = () => { btn.innerHTML = IC.play; barsEl.style.display = "none"; audio = null; };
      audio.play();
    };
  } else {
    div.innerHTML = `${escapeHtml(m.text)}<span class="bubble-time">${fmtTime(m.ts)}</span>`;
  }
  return div;
}

$("back-btn").onclick = () => {
  stopRecording(true);
  $("messages").classList.add("hidden");
  if (currentPeer)
    set(ref(db, "typing/" + chatId(me.uid, currentPeer.uid) + "/" + me.uid), null);
  currentPeer = null;
  if (readListener) readListener();
  if (msgListener) { msgListener(); msgListener = null; }
};

// =====================================================================
// MESAJ TÈKS
// =====================================================================
async function sendMessage() {
  const input = $("msg-input");
  const text = input.value.trim();
  if (!text || !currentPeer) return;
  if (isBlocked(currentPeer.uid)) return toast("Ou bloke moun sa a");
  input.value = "";
  localStorage.removeItem("qelix-draft-" + currentPeer.uid);
  if (P_("soundOut")) beep([880]);
  setTyping(false);
  const cid = chatId(me.uid, currentPeer.uid);
  const msg = { from: me.uid, to: currentPeer.uid, text, ts: Date.now() };
  await push(ref(db, "messages/" + cid), msg);
  const upd = { lastMsg: text.length > 60 ? text.slice(0, 60) + "…" : text, lastTs: msg.ts, lastVoice: false, lastFrom: me.uid };
  update(ref(db, "userChats/" + me.uid + "/" + currentPeer.uid), upd);
  update(ref(db, "userChats/" + currentPeer.uid + "/" + me.uid), { ...upd, username: me.username });
}
$("send-btn").onclick = sendMessage;
$("msg-input").addEventListener("keydown", e => { if (e.key === "Enter" && P_("enter")) sendMessage(); });

function setTyping(v) {
  if (!currentPeer) return;
  const r = ref(db, "typing/" + chatId(me.uid, currentPeer.uid) + "/" + me.uid);
  set(r, v && P_("typing") ? true : null);
}
$("msg-input").addEventListener("input", () => {
  if (currentPeer && P_("drafts")) localStorage.setItem("qelix-draft-" + currentPeer.uid, $("msg-input").value);
  setTyping(true);
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => setTyping(false), 2200);
});

// =====================================================================
// NÒT VOKAL
// =====================================================================
let mediaRecorder = null, recChunks = [], recStart = 0, recTimerInt = null;

async function startRecording() {
  if (!currentPeer) return;
  if (isBlocked(currentPeer.uid)) return toast("Ou bloke moun sa a");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = e => { if (e.data.size) recChunks.push(e.data); };
    mediaRecorder.start();
    recStart = Date.now();
    $("voice-btn").classList.add("recording");
    $("rec-bar").classList.remove("hidden");
    recTimerInt = setInterval(() => {
      $("rec-time").textContent = fmtDur((Date.now() - recStart) / 1000);
    }, 500);
  } catch (e) {
    toast(t("err_mic"));
  }
}
function stopRecording(discard) {
  if (!mediaRecorder) return;
  const wasActive = mediaRecorder.state !== "inactive";
  const chunks = recChunks, start = recStart;
  mediaRecorder.onstop = () => {
    mediaRecorder.stream.getTracks().forEach(tr => tr.stop());
    if (!discard && chunks.length && (!P_("confirmVoice") || confirm("Voye nòt vokal la?"))) {
      const blob = new Blob(chunks, { type: mediaRecorder.mimeType || "audio/webm" });
      const reader = new FileReader();
      reader.onload = async e => {
        const cid = chatId(me.uid, currentPeer.uid);
        const durS = Math.max(1, Math.round((Date.now() - start) / 1000));
        const msg = { from: me.uid, to: currentPeer.uid, type: "voice", audio: e.target.result, dur: fmtDur(durS), ts: Date.now() };
        await push(ref(db, "messages/" + cid), msg);
        const upd = { lastVoice: true, lastMsg: "", lastTs: msg.ts, lastFrom: me.uid, lastDur: msg.dur };
        update(ref(db, "userChats/" + me.uid + "/" + currentPeer.uid), upd);
        update(ref(db, "userChats/" + currentPeer.uid + "/" + me.uid), { ...upd, username: me.username });
      };
      reader.readAsDataURL(blob);
    }
  };
  if (wasActive) mediaRecorder.stop();
  else mediaRecorder.onstop();
  mediaRecorder = null;
  recChunks = [];
  clearInterval(recTimerInt);
  $("voice-btn").classList.remove("recording");
  $("rec-bar").classList.add("hidden");
}
$("voice-btn").onclick = () => mediaRecorder ? stopRecording(false) : startRecording();
$("rec-cancel").onclick = () => stopRecording(true);
$("rec-send").onclick = () => stopRecording(false);

// =====================================================================
// NAVIGASYON 4 ONGLÈ (tankou WhatsApp)
// =====================================================================
let currentTab = "chats";
function switchTab(tab) {
  currentTab = tab;
  ["chats", "status", "calls", "settings"].forEach(x => {
    $("screen-" + x).classList.toggle("hidden", x !== tab);
    document.querySelector(`.nav-btn[data-tab="${x}"]`).classList.toggle("active", x === tab);
  });
  $("header-sub").textContent = t("nav_" + tab);
  if (tab === "chats") { loadSuggestions(); renderConvoList(); }
  if (tab === "status") loadStatusTab();
  if (tab === "calls") loadCallLog();
  if (tab === "settings") fillSettings();
}
document.querySelectorAll(".nav-btn").forEach(b => {
  b.addEventListener("click", () => switchTab(b.dataset.tab));
});
$("me-block-btn").onclick = () => switchTab("settings");

// Fèmen modalyo
document.querySelectorAll("[data-close]").forEach(b => {
  b.onclick = () => {
    $(b.dataset.close).classList.add("hidden");
    if (b.dataset.close === "status-viewer") closeStatusViewer();
  };
});

// =====================================================================
// STATUTS (Story 24h — tèks koulè oswa foto)
// =====================================================================
const STATUS_GRADIENTS = [
  "linear-gradient(135deg,#1e3a8a,#7c3aed)",
  "linear-gradient(135deg,#0e7490,#22d3ee)",
  "linear-gradient(135deg,#7c2d12,#f59e0b)",
  "linear-gradient(135deg,#831843,#ec4899)",
  "linear-gradient(135deg,#134e4a,#4ade80)",
  "linear-gradient(135deg,#312e81,#818cf8)"
];
let STATUS_GROUPS = [];   // [{uid, username, photo, statuses:[...]}]
let MY_STATUSES = [];

function getSeenMap() {
  try { return JSON.parse(localStorage.getItem("qelix-seen-status") || "{}"); }
  catch (e) { return {}; }
}
function setSeen(uid, ts) {
  const m = getSeenMap();
  m[uid] = ts;
  localStorage.setItem("qelix-seen-status", JSON.stringify(m));
}

async function cleanupMyStatuses() {
  try {
    const s = await get(ref(db, "users/" + me.uid + "/statuses"));
    if (!s.exists()) return;
    const old = [];
    s.forEach(ch => { if (Date.now() - ch.val().ts > STATUS_TTL) old.push(ch.key); });
    for (const k of old) {
      await set(ref(db, "users/" + me.uid + "/statuses/" + k), null);
      await set(ref(db, "statusMedia/" + me.uid + "/" + k), null).catch(() => {});
      await set(ref(db, "statusViews/" + me.uid + "/" + k), null).catch(() => {});
    }
  } catch (e) { console.warn(e); }
}

async function loadMyStatuses() {
  MY_STATUSES = [];
  try {
    const s = await get(ref(db, "users/" + me.uid + "/statuses"));
    if (s.exists()) {
      s.forEach(ch => MY_STATUSES.push({ id: ch.key, ...ch.val() }));
      MY_STATUSES = MY_STATUSES.filter(x => Date.now() - x.ts < STATUS_TTL).sort((a, b) => a.ts - b.ts);
    }
  } catch (e) { console.warn(e); }
}

function renderMyStatusRow() {
  if (!me) return;
  $("my-status-avatar").src = me.photo || avatarUrl(me.username);
  const has = MY_STATUSES.length > 0;
  $("my-status-ring").classList.toggle("seen", false);
  $("my-status-ring").style.background = has
    ? "conic-gradient(from 0deg, var(--neon-cyan), var(--neon-violet), var(--neon-pink), var(--neon-cyan))"
    : "rgba(255,255,255,0.16)";
  $("my-status-hint").textContent = has ? MY_STATUSES.length + " · " + fmtDayTime(MY_STATUSES[MY_STATUSES.length - 1].ts) : t("add_status");
}

async function loadStatusTab() {
  await cleanupMyStatuses();
  await loadMyStatuses();
  renderMyStatusRow();

  const uids = new Set();
  try {
    const uc = await get(ref(db, "userChats/" + me.uid));
    if (uc.exists()) Object.keys(uc.val()).forEach(u => uids.add(u));
    const ru = await get(ref(db, "recentUsers"));
    if (ru.exists())
      Object.entries(ru.val()).sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([u]) => uids.add(u));
  } catch (e) { console.warn(e); }
  uids.delete(me.uid);
  Object.keys(blockedMap()).forEach(u => uids.delete(u));

  STATUS_GROUPS = [];
  for (const uid of uids) {
    try {
      const s = await get(ref(db, "users/" + uid + "/statuses"));
      if (!s.exists()) continue;
      let sts = [];
      s.forEach(ch => sts.push({ id: ch.key, ...ch.val() }));
      sts = sts.filter(x => Date.now() - x.ts < STATUS_TTL).sort((a, b) => a.ts - b.ts);
      if (!sts.length) continue;
      const u = await get(ref(db, "users/" + uid));
      const d = u.val() || {};
      STATUS_GROUPS.push({ uid, username: d.username || "?", photo: d.photo || avatarUrl(d.username || "?"), statuses: sts });
    } catch (e) { console.warn(e); }
  }
  STATUS_GROUPS.sort((a, b) => b.statuses[b.statuses.length - 1].ts - a.statuses[a.statuses.length - 1].ts);
  renderStatusList();
}

function renderStatusList() {
  if (!me) return;
  const list = $("status-list");
  list.innerHTML = "";
  if (!STATUS_GROUPS.length) {
    list.innerHTML = `<div class="empty-state"><span class="big-emoji">${svgI('<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>')}</span>${t("status_empty")}</div>`;
    return;
  }
  const seenMap = getSeenMap();
  STATUS_GROUPS.forEach((g, idx) => {
    const lastTs = g.statuses[g.statuses.length - 1].ts;
    const seen = (seenMap[g.uid] || 0) >= lastTs;
    const row = document.createElement("div");
    row.className = "status-row";
    row.innerHTML = `
      <div class="status-ring ${seen ? "seen" : ""}">
        <img data-uid="${g.uid}" class="avatar" src="${escapeHtml(g.photo)}"/>
      </div>
      <div class="my-status-info">
        <div class="my-status-label">@${escapeHtml(g.username)}</div>
        <div class="my-status-hint">${g.statuses.length} · ${fmtDayTime(lastTs)}</div>
      </div>`;
    row.onclick = () => {
      setSeen(g.uid, Date.now());
      const firstUnseen = g.statuses.findIndex(s => s.ts > (getSeenMap()[g.uid] || 0));
      openStatusViewer(STATUS_GROUPS, idx, firstUnseen > 0 ? firstUnseen : 0);
    };
    list.appendChild(row);
  });
}

// ----- Konpoze statu -----
let statusImgData = null, statusVidData = null, statusColorIdx = 0;
const MAX_VIDEO = 5 * 1024 * 1024; // 5 MB
const VID_BIG = { kr: "Videyo a twò gwo (maks 5 MB).", fr: "Vidéo trop lourde (max 5 Mo).", en: "Video too large (max 5 MB).", es: "Video demasiado grande (máx. 5 MB)." };
const VID_ERR = { kr: "Videyo a pa pase. Eseye ankò.", fr: "Échec de la vidéo. Réessayez.", en: "Video failed. Try again.", es: "Falló el video. Inténtalo de nuevo." };
function clearStatusVideo() {
  statusVidData = null;
  const p = $("status-text-preview");
  if (p.querySelector("video")) p.innerHTML = "";
  p.setAttribute("contenteditable", "true");
}
$("my-status-add").onclick = e => { e.stopPropagation(); openStatusComposer(); };
$("my-status-row").addEventListener("click", async () => {
  await loadMyStatuses();
  if (MY_STATUSES.length) openStatusViewer([{ uid: me.uid, username: me.username, photo: me.photo || avatarUrl(me.username), statuses: MY_STATUSES }], 0, 0);
  else openStatusComposer();
});

function openStatusComposer() {
  statusImgData = null;
  statusColorIdx = 0;
  clearStatusVideo();
  const prev = $("status-text-preview");
  prev.innerText = "";
  prev.style.background = STATUS_GRADIENTS[0];
  const box = $("status-colors");
  box.innerHTML = "";
  STATUS_GRADIENTS.forEach((g, i) => {
    const dot = document.createElement("button");
    dot.className = "status-color-dot" + (i === 0 ? " active" : "");
    dot.style.background = g;
    dot.onclick = () => {
      statusColorIdx = i;
      statusImgData = null;
      clearStatusVideo();
      prev.style.background = g;
      box.querySelectorAll(".status-color-dot").forEach(d => d.classList.remove("active"));
      dot.classList.add("active");
    };
    box.appendChild(dot);
  });
  $("status-composer").classList.remove("hidden");
  prev.focus();
}
$("status-text-preview").addEventListener("input", () => {
  if ($("status-text-preview").innerText.trim()) $("status-text-preview").style.background = STATUS_GRADIENTS[statusColorIdx];
});
$("status-photo-btn").onclick = () => {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = "image/*,video/*";
  inp.onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    const prev = $("status-text-preview");
    if (f.type.startsWith("video/")) {
      if (f.size > MAX_VIDEO) return toast(VID_BIG[LANG]);
      const reader = new FileReader();
      reader.onload = ev => {
        statusImgData = null;
        statusVidData = ev.target.result;
        const v = document.createElement("video");
        v.src = statusVidData; v.controls = true; v.playsInline = true;
        prev.innerHTML = "";
        prev.setAttribute("contenteditable", "false");
        prev.style.background = "#000";
        prev.appendChild(v);
      };
      reader.readAsDataURL(f);
      return;
    }
    clearStatusVideo();
    statusImgData = await fileToBase64(f, 1920, 0.92);
    $("status-text-preview").innerText = "";
    $("status-text-preview").style.background = `center/cover no-repeat url(${statusImgData})`;
  };
  inp.click();
};
$("status-post-btn").onclick = async () => {
  if (P_("confirmStatus") && !confirm("Poste stati a?")) return;
  const text = $("status-text-preview").innerText.trim();
  if (statusVidData) {
    const btn = $("status-post-btn");
    btn.disabled = true;
    try {
      // videyo a rete apa pou l pa alouti chajman pwofil yo
      const id = push(ref(db, "users/" + me.uid + "/statuses")).key;
      await set(ref(db, "statusMedia/" + me.uid + "/" + id), statusVidData);
      await set(ref(db, "users/" + me.uid + "/statuses/" + id), { type: "video", ts: Date.now() });
      await set(ref(db, "recentUsers/" + me.uid), Date.now());
      clearStatusVideo();
      $("status-composer").classList.add("hidden");
      toast(t("status_posted"));
      await loadStatusTab();
    } catch (e) { console.warn(e); toast(VID_ERR[LANG]); }
    finally { btn.disabled = false; }
    return;
  }
  if (statusImgData) {
    const btn = $("status-post-btn");
    btn.disabled = true;
    try {
      const id = push(ref(db, "users/" + me.uid + "/statuses")).key;
      await set(ref(db, "statusMedia/" + me.uid + "/" + id), statusImgData);
      await set(ref(db, "users/" + me.uid + "/statuses/" + id), { type: "image", ts: Date.now() });
      await set(ref(db, "recentUsers/" + me.uid), Date.now());
      statusImgData = null;
      $("status-composer").classList.add("hidden");
      toast(t("status_posted"));
      await loadStatusTab();
    } catch (e) { console.warn(e); toast("Foto a pa pase. Eseye ankò."); }
    finally { btn.disabled = false; }
    return;
  }
  if (!text) return;
  const st = { type: "text", text: text.slice(0, 500), bg: STATUS_GRADIENTS[statusColorIdx], ts: Date.now() };
  await push(ref(db, "users/" + me.uid + "/statuses"), st);
  await set(ref(db, "recentUsers/" + me.uid), Date.now());
  $("status-composer").classList.add("hidden");
  toast(t("status_posted"));
  await loadStatusTab();
};

// ----- Viewer statu -----
let SV = { items: [], userIdx: 0, itemIdx: 0, timer: null };
function openStatusViewer(items, userIdx, itemIdx) {
  SV.items = items; SV.userIdx = userIdx; SV.itemIdx = itemIdx || 0;
  $("status-viewer").classList.remove("hidden");
  renderSVItem();
}
function closeStatusViewer() {
  clearTimeout(SV.timer);
  $("status-viewer").classList.add("hidden");
  $("sv-content").innerHTML = ""; // kanpe videyo a
  renderStatusList();
}
function renderSVItem() {
  clearTimeout(SV.timer);
  const u = SV.items[SV.userIdx];
  if (!u) return closeStatusViewer();
  const st = u.statuses[SV.itemIdx];
  if (!st) return closeStatusViewer();
  setSeen(u.uid, Date.now());
  $("sv-avatar").dataset.uid = u.uid;
  $("sv-avatar").src = u.photo;
  $("sv-name").textContent = "@" + u.username;
  $("sv-time").textContent = fmtDayTime(st.ts);
  const box = $("sv-progress");
  box.innerHTML = "";
  u.statuses.forEach((s, i) => {
    const seg = document.createElement("div");
    seg.className = "seg" + (i < SV.itemIdx ? " done" : "");
    seg.innerHTML = "<i></i>";
    box.appendChild(seg);
  });
  const segI = box.children[SV.itemIdx] && box.children[SV.itemIdx].firstChild;
  const c = $("sv-content");
  c.innerHTML = "";
  statusViewsFor(u, st);
  if (st.type === "video") return showStatusVideo(u, st, c, segI);
  if (st.type === "image" && !st.image) return showStatusImage(u, st, c, segI);
  if (st.type === "image" && st.image) {
    const img = document.createElement("img");
    img.className = "sv-img"; img.src = st.image;
    c.appendChild(img);
  } else {
    const d = document.createElement("div");
    d.className = "sv-text";
    d.style.background = st.bg || STATUS_GRADIENTS[0];
    d.textContent = st.text || "";
    c.appendChild(d);
  }
  if (segI) {
    segI.style.transition = "none"; segI.style.width = "0";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      segI.style.transition = "width 5s linear";
      segI.style.width = "100%";
    }));
  }
  SV.timer = setTimeout(svNext, 5000);
}
async function showStatusImage(u, st, c, segI) {
  const img = document.createElement("img");
  img.className = "sv-img";
  c.appendChild(img);
  SV.timer = setTimeout(svNext, 20000);
  const gone = () => !img.isConnected || $("status-viewer").classList.contains("hidden");
  try {
    const data = (await get(ref(db, "statusMedia/" + u.uid + "/" + st.id))).val();
    if (gone()) return;
    if (!data || !data.startsWith("data:image/")) throw new Error("no image");
    img.onload = () => {
      if (gone()) return;
      clearTimeout(SV.timer);
      if (segI) { segI.style.transition = "width 5s linear"; segI.style.width = "100%"; }
      SV.timer = setTimeout(svNext, 5000);
    };
    img.src = data;
  } catch (e) { console.warn(e); }
}

// ----- Kiyès ki gade stati a -----
async function statusViewsFor(u, st) {
  const btn = $("sv-views");
  btn.classList.add("hidden");
  $("sv-viewers").classList.add("hidden");
  if (!st.id) return;
  if (u.uid !== me.uid) {
    if (P_("statusViews")) set(ref(db, "statusViews/" + u.uid + "/" + st.id + "/" + me.uid), Date.now()).catch(() => {});
    return;
  }
  const current = () => SV.items[SV.userIdx] === u && u.statuses[SV.itemIdx] === st;
  try {
    const list = Object.entries((await get(ref(db, "statusViews/" + me.uid + "/" + st.id))).val() || {}).sort((a, b) => b[1] - a[1]);
    if (!current()) return;
    btn.innerHTML = `${EYE}<span>${list.length}</span>`;
    btn.classList.remove("hidden");
    btn.onclick = async () => {
      clearTimeout(SV.timer);
      const v = $("sv-content").querySelector("video");
      if (v) v.pause();
      const rows = await Promise.all(list.map(async ([uid, ts]) => {
        const d = (await get(ref(db, "users/" + uid))).val() || {};
        return `<div class="viewer-row"><img class="avatar" data-uid="${escapeHtml(uid)}" src="${escapeHtml(d.photo || avatarUrl(d.username || "?"))}"/><span>${escapeHtml(d.name || "@" + (d.username || "?"))}</span><small>${fmtDayTime(ts)}</small></div>`;
      }));
      if (!current()) return;
      const box = $("sv-viewers");
      box.innerHTML = `<button type="button" class="sv-close">Fèmen</button>` + (rows.join("") || "<p>Poko gen moun ki gade l</p>");
      box.querySelector("button").onclick = () => renderSVItem();
      box.classList.remove("hidden");
    };
  } catch (e) { console.warn(e); }
}
async function showStatusVideo(u, st, c, segI) {
  const v = document.createElement("video");
  v.className = "sv-img"; v.playsInline = true;
  c.appendChild(v);
  // pase sou pwochen an si videyo a pa chaje
  SV.timer = setTimeout(svNext, 20000);
  const gone = () => !v.isConnected || $("status-viewer").classList.contains("hidden");
  try {
    const data = (await get(ref(db, "statusMedia/" + u.uid + "/" + st.id))).val();
    if (gone()) return;
    if (!data || !data.startsWith("data:video/")) throw new Error("no video");
    v.ontimeupdate = () => { if (segI && v.duration) segI.style.width = (v.currentTime / v.duration * 100) + "%"; };
    v.onplaying = () => clearTimeout(SV.timer);
    v.onended = () => { if (!gone()) svNext(); };
    v.src = data;
    await v.play().catch(() => { v.muted = true; return v.play(); });
  } catch (e) { console.warn(e); if (!gone()) toast(VID_ERR[LANG]); }
}
function svNext() {
  const u = SV.items[SV.userIdx];
  if (!u) return closeStatusViewer();
  if (SV.itemIdx < u.statuses.length - 1) SV.itemIdx++;
  else if (SV.userIdx < SV.items.length - 1) { SV.userIdx++; SV.itemIdx = 0; }
  else return closeStatusViewer();
  renderSVItem();
}
function svPrev() {
  if (SV.itemIdx > 0) SV.itemIdx--;
  else if (SV.userIdx > 0) { SV.userIdx--; SV.itemIdx = SV.items[SV.userIdx].statuses.length - 1; }
  else SV.itemIdx = 0;
  renderSVItem();
}
$("sv-next").onclick = svNext;
$("sv-prev").onclick = svPrev;

// =====================================================================
// SISTÈM APÈL (odyo / videyo — sinyalizasyon an tan reyèl via RTDB)
// =====================================================================
let activeCall = null;        // {id, peer, type, isCaller, status, startTs}
let incCall = null;           // apèl k ap antre
let callReqListener = null, callStatusListener = null, callTimerInt = null;

function watchIncomingCalls() {
  if (callReqListener) callReqListener();
  callReqListener = onValue(ref(db, "callRequests/" + me.uid), snap => {
    const v = snap.val();
    if (v && !activeCall && !incCall && !isBlocked(v.from)) showIncoming(v);
  });
}

async function showIncoming(v) {
  incCall = v;
  startRing();
  const u = await get(ref(db, "users/" + v.from));
  const ud = u.val() || {};
  $("inc-avatar").src = ud.photo || avatarUrl(v.fromName);
  $("inc-avatar").dataset.uid = v.from;
  $("inc-name").textContent = "@" + v.fromName;
  $("inc-type").textContent = (v.type === "video" ? t("video_call") : t("audio_call")) + " · " + t("incoming_call");
  $("incoming-call").classList.remove("hidden");
  notifyBrowser(t("incoming_call"), "@" + v.fromName);
  // 45 segonn san repons → fini
  incCall._to = setTimeout(async () => {
    if (!incCall) return;
    await update(ref(db, "calls/" + v.callId), { status: "ended", endTs: Date.now() }).catch(() => {});
    await set(ref(db, "callRequests/" + me.uid), null).catch(() => {});
    $("incoming-call").classList.add("hidden");
    incCall = null;
  }, 45000);
}

$("inc-accept").onclick = async () => {
  const v = incCall; if (!v || callBusy) return;
  stopRing();
  callBusy = true;
  clearTimeout(v._to);
  $("incoming-call").classList.add("hidden");
  try {
    const rec = (await get(ref(db, "calls/" + v.callId))).val();
    if (!rec || rec.status !== "ringing" || !rec.offer) { toast(t("call_ended")); return; }
    localStream = await getMedia(v.type);
    if (!localStream) {
      await update(ref(db, "calls/" + v.callId), { status: "rejected", endTs: Date.now() });
      return;
    }
    const ud = (await get(ref(db, "users/" + v.from))).val() || {};
    activeCall = { id: v.callId, peer: { uid: v.from, username: v.fromName, photo: ud.photo }, type: v.type, isCaller: false, status: "active" };
    createPeer(v.callId, "calleeCandidates");
    await pc.setRemoteDescription(rec.offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await update(ref(db, "calls/" + v.callId), { answer: { type: answer.type, sdp: answer.sdp }, status: "active", answeredTs: Date.now() });
    watchCandidates(v.callId, "callerCandidates");
    showCallUI(t("in_call"));
    listenCallStatus();
  } catch (e) {
    console.warn(e); toast(t("call_ended"));
    await update(ref(db, "calls/" + v.callId), { status: "ended", endTs: Date.now() }).catch(() => {});
    hangupCleanup();
  } finally {
    await set(ref(db, "callRequests/" + me.uid), null).catch(() => {});
    incCall = null; callBusy = false;
  }
};

$("inc-decline").onclick = async () => {
  const v = incCall; if (!v) return;
  stopRing();
  clearTimeout(v._to);
  await update(ref(db, "calls/" + v.callId), { status: "rejected", endTs: Date.now() });
  await set(ref(db, "callRequests/" + me.uid), null);
  $("incoming-call").classList.add("hidden");
  incCall = null;
  loadCallLog();
};

// ----- WebRTC : son ak videyo -----
const ICE = { iceServers: [
  { urls: "stun:stun.l.google.com:19302" },
  // Mete sèvè TURN ou isit la:
  // { urls: "turn:...", username: "...", credential: "..." }
] };
let pc = null, localStream = null, rtcUnsubs = [], callBusy = false;

async function getMedia(type) {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: P_("noise"), echoCancellation: P_("echo"), autoGainControl: P_("gain") },
      video: type === "video" ? { facingMode: P_("camera"), ...(P_("saver") ? { width: 320, height: 240, frameRate: 15 } : {}) } : false });
  } catch (e) { toast(t("err_mic")); return null; }
}
function createPeer(callId, mySide) {
  pc = new RTCPeerConnection(ICE);
  localStream.getTracks().forEach(tr => pc.addTrack(tr, localStream));
  pc.onicecandidate = e => { if (e.candidate) set(push(ref(db, "calls/" + callId + "/" + mySide)), e.candidate.toJSON()); };
  pc.ontrack = e => { $("remote-media").srcObject = e.streams[0]; $("remote-media").play().catch(() => {}); };
  const video = localStream.getVideoTracks().length > 0;
  $("local-video").srcObject = video ? localStream : null;
  $("local-video").classList.toggle("hidden", !video);
  $("remote-media").classList.toggle("hidden", !video);
  $("call-modal").classList.toggle("video", video);
}
function watchCandidates(callId, side) {
  const seen = new Set(), peer = pc;
  rtcUnsubs.push(onValue(ref(db, "calls/" + callId + "/" + side), snap => {
    snap.forEach(ch => {
      if (seen.has(ch.key)) return;
      seen.add(ch.key);
      peer.addIceCandidate(ch.val()).catch(e => console.warn(e));
    });
  }));
}
function stopMedia() {
  rtcUnsubs.forEach(u => u()); rtcUnsubs = [];
  if (pc) { pc.close(); pc = null; }
  if (localStream) { localStream.getTracks().forEach(tr => tr.stop()); localStream = null; }
  $("remote-media").srcObject = null;
  $("local-video").srcObject = null;
}

async function startCall(peer, type) {
  if (activeCall || callBusy || !peer) return;
  callBusy = true;
  try {
    localStream = await getMedia(type);
    if (!localStream) return;
    const cRef = push(ref(db, "calls"));
    const callId = cRef.key;
    createPeer(callId, "callerCandidates");
    const offer = await pc.createOffer();
    await set(cRef, {
      caller: me.uid, callee: peer.uid, callerName: me.username, calleeName: peer.username,
      type, ts: Date.now(), status: "ringing", offer: { type: offer.type, sdp: offer.sdp }
    });
    await pc.setLocalDescription(offer);
    activeCall = { id: callId, peer, type, isCaller: true, status: "ringing" };
    await set(ref(db, "callRequests/" + peer.uid), { callId, from: me.uid, fromName: me.username, type, ts: Date.now() });
    showCallUI(t("calling"));
    const myPc = pc;
    rtcUnsubs.push(onValue(ref(db, "calls/" + callId + "/answer"), async snap => {
      const answer = snap.val();
      if (!answer || myPc.signalingState !== "have-local-offer") return;
      await myPc.setRemoteDescription(answer);
      watchCandidates(callId, "calleeCandidates");
    }));
    listenCallStatus();
  } catch (e) {
    console.warn(e); stopMedia(); activeCall = null; toast(t("call_ended"));
    return;
  } finally { callBusy = false; }
  // 45 segonn san repons
  activeCall._ringTo = setTimeout(async () => {
    if (activeCall && activeCall.status === "ringing") {
      await update(ref(db, "calls/" + activeCall.id), { status: "ended", endTs: Date.now() }).catch(() => {});
      await hangupCleanup();
      toast(t("call_ended"));
    }
  }, 45000);
}

function listenCallStatus() {
  if (callStatusListener) callStatusListener();
  callStatusListener = onValue(ref(db, "calls/" + activeCall.id + "/status"), snap => {
    const st = snap.val();
    if (!st || !activeCall) return;
    activeCall.status = st;
    if (st === "active") {
      clearTimeout(activeCall._ringTo);
      showCallUI(t("in_call"));
      startCallTimer();
    } else if (st === "ended") {
      toast(t("call_ended"));
      finishCall();
    } else if (st === "rejected") {
      toast(t("call_rejected"));
      finishCall();
    }
  });
}

function showCallUI(stateText) {
  $("call-avatar").src = (activeCall.peer && (activeCall.peer.photo || avatarUrl(activeCall.peer.username))) || avatarUrl("?");
  $("call-avatar").dataset.uid = activeCall.peer.uid;
  $("call-name").textContent = "@" + activeCall.peer.username;
  $("call-state").textContent = stateText;
  $("call-mute").classList.toggle("on", !!localStream && localStream.getAudioTracks().some(tr => !tr.enabled));
  $("call-speaker").classList.remove("on");
  $("call-modal").classList.remove("hidden");
}
function startCallTimer() {
  clearInterval(callTimerInt);
  activeCall.startTs = Date.now();
  callTimerInt = setInterval(() => {
    if (activeCall) $("call-state").textContent = t("in_call") + " · " + fmtDur((Date.now() - activeCall.startTs) / 1000);
  }, 1000);
}
async function hangupCleanup() {
  if (callStatusListener) { callStatusListener(); callStatusListener = null; }
  clearInterval(callTimerInt);
  clearTimeout(activeCall && activeCall._ringTo);
  stopMedia();
  activeCall = null;
  $("call-modal").classList.add("hidden");
  loadCallLog();
}
$("call-hangup").onclick = async () => {
  if (!activeCall) return;
  await update(ref(db, "calls/" + activeCall.id), { status: "ended", endTs: Date.now() });
  await set(ref(db, "callRequests/" + activeCall.peer.uid), null).catch(() => {});
  await hangupCleanup();
};
function finishCall() { if (activeCall) hangupCleanup(); }
$("call-mute").onclick = () => {
  const muted = $("call-mute").classList.toggle("on");
  if (localStream) localStream.getAudioTracks().forEach(tr => { tr.enabled = !muted; });
};
$("call-speaker").onclick = () => $("call-speaker").classList.toggle("on");

// Bouton apèl nan header mesaj la
$("call-btn").onclick = () => currentPeer && startCall(currentPeer, "audio");
$("video-btn").onclick = () => currentPeer && startCall(currentPeer, "video");
let pvListener = null;
async function openProfile(uid, username) {
  const d = (await get(ref(db, "users/" + uid))).val() || {};
  $("pv-photo").dataset.uid = uid;
  $("pv-photo").src = d.photo || avatarUrl(username);
  $("pv-name").textContent = d.name ? d.name + " (@" + (d.username || username) + ")" : "@" + (d.username || username);
  const link = /^https?:\/\//i.test(d.link || "") ? d.link : "";
  $("pv-link").textContent = link;
  link ? $("pv-link").setAttribute("href", link) : $("pv-link").removeAttribute("href");
  $("pv-bio").textContent = d.bio || "";
  $("pv-uid").textContent = d.uid9 || "--------";
  if (pvListener) pvListener();
  pvListener = onValue(ref(db, "status/" + uid), sn => {
    const p = sn.val();
    $("pv-presence").textContent = p && p.online ? "Anliy" : p && p.lastSeen ? "Dènye fwa: " + fmtDayTime(p.lastSeen) : "";
  });
  $("pv-msg").onclick = () => {
    $("profile-modal").classList.add("hidden");
    openConversation({ uid, username });
  };
  $("profile-modal").classList.remove("hidden");
}
const showPeerProfile = () => currentPeer && openProfile(currentPeer.uid, currentPeer.username);
$("peer-profile-btn").onclick = showPeerProfile;
document.querySelector(".peer-info").onclick = showPeerProfile;

// ----- Istorik apèl -----
async function loadCallLog() {
  if (!me) return;
  const list = $("call-list");
  list.innerHTML = "";
  try {
    const snap = await get(ref(db, "calls"));
    const all = [];
    snap.forEach(ch => {
      const v = ch.val();
      if (v && (v.caller === me.uid || v.callee === me.uid)) all.push({ id: ch.key, ...v });
    });
    all.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const recent = all.slice(0, 25);
    if (!recent.length) {
      list.innerHTML = `<div class="empty-state"><span class="big-emoji">${svgI('<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>')}</span>${t("calls_empty")}</div>`;
      return;
    }
    for (const c of recent) {
      const outgoing = c.caller === me.uid;
      const otherUid = outgoing ? c.callee : c.caller;
      const otherName = outgoing ? c.calleeName : c.callerName;
      const answered = c.status === "active" || !!c.answeredTs;
      const missed = !outgoing && !answered;
      const row = document.createElement("div");
      row.className = "call-item";
      row.innerHTML = `
        <img data-uid="${otherUid}" class="avatar" src="${avatarUrl(otherName)}"/>
        <span class="call-dir ${missed ? "missed" : "ok"}">${outgoing ? IC.outCall : IC.inCall}</span>
        <div class="call-info">
          <div class="call-name-row ${missed ? "missed" : ""}">@${escapeHtml(otherName || "?")}</div>
          <div class="call-sub">${c.type === "video" ? IC.videoSm : IC.phoneSm}
            <span>${missed ? t("missed") : outgoing ? t("outgoing") : t("incoming")} · ${fmtDayTime(c.ts)}</span></div>
        </div>
        <button class="call-again">${IC.phoneSm}</button>`;
      row.querySelector(".call-again").onclick = e => {
        e.stopPropagation();
        startCall({ uid: otherUid, username: otherName }, "audio");
      };
      row.onclick = () => openConversation({ uid: otherUid, username: otherName });
      list.appendChild(row);
      // Foto vrè si disponib
      get(ref(db, "users/" + otherUid)).then(s => {
        if (s.exists() && s.val().photo) row.querySelector(".avatar").src = s.val().photo;
      });
    }
  } catch (e) { console.warn(e); }
}

// =====================================================================
// PARAMÈT
// =====================================================================
function fillSettings() {
  if (!me) return;
  $("settings-avatar").dataset.uid = me.uid;
  $("settings-avatar").src = me.photo || avatarUrl(me.username);
  $("settings-name").textContent = me.name || "@" + me.username;
  $("settings-uid").textContent = me.uid9 || "--------";
  $("set-notif").checked = notifOn();
}
function notifOn() { return localStorage.getItem("qelix-notif") === "1"; }

$("settings-copy-uid").onclick = () => copyText(me.uid9, t("uid_copied"));
$("settings-photo-btn").onclick = () => $("settings-photo-input").click();
$("settings-photo-input").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  const data = await fileToBase64(file);
  await update(ref(db, "users/" + me.uid), { photo: data });
  me.photo = data;
  $("mp-img").src = data;
  $("settings-avatar").src = data;
  $("me-avatar").src = data;
  toast(t("photo_updated"));
});
$("set-share-btn").onclick = () =>
  copyText(location.origin + location.pathname + "?user=" + me.username, t("link_copied"));
$("set-notif").addEventListener("change", async e => {
  if (e.target.checked) {
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission();
    }
    localStorage.setItem("qelix-notif", "1");
    toast(t("notif_on"));
  } else {
    localStorage.setItem("qelix-notif", "0");
    toast(t("notif_off"));
  }
});
$("set-password-btn").onclick = () => {
  $("pw-error").textContent = "";
  $("pw-current").value = ""; $("pw-new").value = ""; $("pw-confirm").value = "";
  $("password-modal").classList.remove("hidden");
};
$("pw-save").onclick = async () => {
  const err = $("pw-error");
  err.textContent = "";
  const cur = $("pw-current").value, nw = $("pw-new").value, cf = $("pw-confirm").value;
  if (nw.length < 6 || nw !== cf) { err.textContent = t("pw_err"); return; }
  const user = auth.currentUser;
  if (!user) { err.textContent = t("pw_err_auth"); return; }
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, cur));
    await updatePassword(user, nw);
    $("password-modal").classList.add("hidden");
    toast(t("pw_ok"));
  } catch (e) {
    err.textContent = e.code === "auth/wrong-password" || e.code === "auth/invalid-credential"
      ? t("pw_err_auth")
      : e.code === "auth/requires-recent-login" ? t("pw_err_recent") : "Erè: " + e.message;
  }
};
$("set-logout-btn").onclick = async () => {
  try { if (activeCall) { await update(ref(db, "calls/" + activeCall.id), { status: "ended", endTs: Date.now() }); } } catch (e) {}
  await set(ref(db, "status/" + me.uid), P_("online") ? { online: false, lastSeen: Date.now() } : { online: false }).catch(() => {});
  signOut(auth);
};

// =====================================================================
// PWA — Enstalasyon ak Service Worker
// =====================================================================
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredInstall = e;
  $("install-btn").classList.remove("hidden");
});
$("install-btn").onclick = async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  const { outcome } = await deferredInstall.userChoice;
  if (outcome === "accepted") toast(t("installing"));
  deferredInstall = null;
  $("install-btn").classList.add("hidden");
};
window.addEventListener("appinstalled", () => toast(t("installed")));

if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("sw.js").catch(e => console.warn("SW:", e));

// =====================================================================
// SANT PARAMÈT
// =====================================================================
const svgI = p => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const CAT_IC = {
  acc: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  priv: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  look: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 8h7M12 12h9M12 16h7"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  notif: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  call: '<path d="m16 13 6 4V7l-6 4"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  data: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 4 18 4 18 0V5"/><path d="M3 12c0 4 18 4 18 0"/>'
};
const ACCENTS = {
  def: ["Orijinal", "59 130 246", "139 92 246", "34 211 238"],
  blue: ["Ble elektrik", "37 99 235", "59 130 246", "56 189 248"],
  violet: ["Vyolèt", "124 58 237", "168 85 247", "196 181 253"],
  cyan: ["Syan", "8 145 178", "6 182 212", "103 232 249"],
  pink: ["Woz neon", "219 39 119", "236 72 153", "249 168 212"],
  green: ["Vèt matrix", "22 163 74", "34 197 94", "134 239 172"],
  gold: ["Lò", "202 138 4", "234 179 8", "253 224 71"]
};
const sw = (k, l, d = false) => ({ k, l, d, type: "switch" });
const sel = (k, l, d, o) => ({ k, l, d, o, type: "select" });
const rng = (k, l, d, min, max) => ({ k, l, d, min, max, type: "range" });
const act = (k, l, run) => ({ k, l, run, type: "action" });
const info = (k, l, value) => ({ k, l, value, type: "info" });
const hours = Array.from({ length: 24 }, (_, i) => [String(i), i + "h"]);

const CATS = [
  { id: "acc", title: "Kont ak idantite", items: [
    act("bio", "Ekri oswa chanje Bio mwen", editBio),
    act("pw", "Chanje modpas", () => $("set-password-btn").click()),
    act("photo", "Chanje foto pwofil", () => $("settings-photo-btn").click()),
    act("uid", "Kopye UID mwen", () => $("settings-copy-uid").click()),
    act("share", "Pataje lyen pwofil mwen", () => $("set-share-btn").click()),
    act("logins", "Istorik koneksyon (telefòn sa a)", () => alert((readJson("qelix-logins", [])).map(x => new Date(x).toLocaleString()).join("\n") || "-"))
  ] },
  { id: "priv", title: "Konfidansyalite ak sekirite", items: [
    sw("online", "Montre lè mwen anliy", true),
    sw("receipts", "Konfimasyon lekti (je a)", true),
    sw("typing", "Montre lè m ap ekri", true),
    sw("statusViews", "Montre moun mwen gade stati yo", true),
    sw("privacyBlur", "Flou ekran an lè m chanje fenèt"),
    act("pin", "Mete oswa retire kòd PIN 4 chif", setPin),
    sel("autolock", "Vewouye otomatikman", "0", [["0", "Lè m louvri app la"], ["1", "Apre 1 min"], ["5", "Apre 5 min"], ["15", "Apre 15 min"]]),
    act("block", "Bloke yon @username (sou telefòn sa a)", blockUser),
    act("unblock", "Debloke yon @username", unblockUser)
  ] },
  { id: "look", title: "Aparans", items: [
    sel("accent", "Koulè limyè neon", "def", Object.entries(ACCENTS).map(([k, v]) => [k, v[0]])),
    rng("blur", "Flou vè a (%)", 100, 0, 200),
    rng("glow", "Entansite limyè (%)", 100, 0, 200),
    sw("orbs", "Boul limyè k ap flote", true),
    sw("grid", "Efè griy"),
    sw("oled", "Mòd nwa pwofon (OLED)"),
    sw("motion", "Animasyon", true),
    sel("font", "Polis karaktè", "system", [["system", "Orijinal"], ["Inter", "Inter"], ["Orbitron", "Orbitron"], ["JetBrains Mono", "JetBrains Mono"]]),
    rng("fontSize", "Gwosè tèks mesaj", 15, 12, 22),
    sel("bubble", "Fòm bul mesaj", "round", [["round", "Awondi"], ["angle", "Angilè"], ["clear", "Transparan"]]),
    rng("bubbleWidth", "Lajè bul mesaj (%)", 78, 55, 95),
    sw("compact", "Lis diskisyon sere"),
    sw("suggest", "Montre sijesyon itilizatè", true),
    sw("navLabels", "Non anba ikòn yo", true),
    sw("times", "Montre lè sou mesaj", true)
  ] },
  { id: "chat", title: "Diskisyon ak vwa", items: [
    sw("enter", "Voye ak touch Antre", true),
    sw("spell", "Koreksyon òtograf", true),
    sw("drafts", "Sove bouyon mesaj", true),
    sw("confirmVoice", "Konfime anvan m voye nòt vokal"),
    sw("confirmStatus", "Konfime anvan m poste yon stati"),
    sel("speed", "Vitès lekti vwa", "1", [["1", "1x"], ["1.5", "1.5x"], ["2", "2x"]]),
    act("export", "Ekspòte chat mwen yo (tèks)", exportChats),
    act("clearChats", "Retire tout chat nan lis mwen", async () => { if (confirm("Retire tout chat nan lis ou?")) await set(ref(db, "userChats/" + me.uid), null); })
  ] },
  { id: "notif", title: "Notifikasyon ak son (lè app la louvri)", items: [
    sw("preview", "Montre tèks mesaj nan notifikasyon", true),
    sw("soundIn", "Son lè mesaj antre", true),
    sw("soundOut", "Son lè mesaj ale", true),
    sw("ring", "Son apèl k ap antre", true),
    rng("volume", "Volim son yo (%)", 50, 0, 100),
    sw("vibrate", "Vibrasyon", true),
    sw("dnd", "Pa deranje m"),
    sel("dndFrom", "Pa deranje: depi", "22", hours),
    sel("dndTo", "Pa deranje: jiska", "6", hours),
    act("testSound", "Eseye son an", () => beep([660, 880]))
  ] },
  { id: "call", title: "Apèl odyo ak videyo", items: [
    sw("noise", "Diminye bri", true),
    sw("echo", "Retire eko", true),
    sw("gain", "Ajiste volim mikwo otomatikman", true),
    sw("saver", "Ekonomize done (videyo pi piti)"),
    sel("camera", "Kamera pou kòmanse", "user", [["user", "Devan"], ["environment", "Dèyè"]])
  ] },
  { id: "data", title: "Estòkaj ak lòt", items: [
    info("used", "Espas app la sou telefòn nan", () => Math.round(JSON.stringify(localStorage).length / 1024) + " KB"),
    act("cache", "Netwaye kach la", async () => { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); toast("Kach la netwaye"); }),
    act("reset", "Remete paramèt yo jan yo te ye", () => { if (confirm("Remete tout paramèt yo?")) { S = {}; saveS(); buildCenter(); } }),
    act("logout", "Dekonekte", () => $("set-logout-btn").click())
  ] }
];

function readJson(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
let S = readJson("qelix-settings", {});
const DEF = {};
CATS.forEach(c => c.items.forEach(i => { if ("d" in i) DEF[i.k] = i.d; }));
function P_(k) { return k in S ? S[k] : DEF[k]; }
function saveS() {
  localStorage.setItem("qelix-settings", JSON.stringify(S));
  applySettings();
  if (me) set(ref(db, "settings/" + me.uid), S).catch(() => {});
}

function applySettings() {
  const root = document.documentElement.style, b = document.body.classList;
  const a = ACCENTS[P_("accent")] || ACCENTS.def;
  const [, c1, c2, c3] = a;
  root.setProperty("--c1", c1); root.setProperty("--c2", c2); root.setProperty("--c3", c3);
  root.setProperty("--neon-blue", `rgb(${c1})`); root.setProperty("--neon-violet", `rgb(${c2})`); root.setProperty("--neon-cyan", `rgb(${c3})`);
  root.setProperty("--bk", P_("blur") / 100);
  root.setProperty("--gi", P_("glow") / 100);
  root.setProperty("--fs", P_("fontSize") + "px");
  root.setProperty("--bw", P_("bubbleWidth") + "%");
  P_("oled") ? root.setProperty("--bg", "#000000") : root.removeProperty("--bg");
  const f = P_("font");
  if (f !== "system" && !document.getElementById("font-" + f)) {
    const l = document.createElement("link");
    l.id = "font-" + f; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=" + f.replace(/ /g, "+") + "&display=swap";
    document.head.appendChild(l);
  }
  document.body.style.fontFamily = f === "system" ? "" : `'${f}', sans-serif`;
  b.toggle("no-orbs", !P_("orbs")); b.toggle("grid-fx", P_("grid")); b.toggle("no-motion", !P_("motion"));
  b.toggle("oled", P_("oled")); b.toggle("compact", P_("compact")); b.toggle("no-suggest", !P_("suggest"));
  b.toggle("no-nav-labels", !P_("navLabels")); b.toggle("no-times", !P_("times"));
  b.toggle("bubble-angle", P_("bubble") === "angle"); b.toggle("bubble-clear", P_("bubble") === "clear");
  $("msg-input").spellcheck = P_("spell");
  $("msg-input").setAttribute("autocorrect", P_("spell") ? "on" : "off");
}

function buildCenter() {
  let box = $("settings-center");
  if (!box) {
    box = document.createElement("div");
    box.id = "settings-center";
    $("screen-settings").appendChild(box);
  }
  box.innerHTML = `<div class="set-search glass-soft">${svgI('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>')}<input type="search" placeholder="Chèche yon paramèt..."></div>`;
  CATS.forEach(cat => {
    const d = document.createElement("details");
    d.className = "acc glass";
    d.innerHTML = `<summary><span class="set-ic">${svgI(CAT_IC[cat.id])}</span><span class="set-label">${cat.title}</span><span class="acc-n">${cat.items.length}</span>${svgI('<path d="m6 9 6 6 6-6"/>')}</summary>`;
    cat.items.forEach(it => {
      const row = document.createElement(it.type === "action" ? "button" : "label");
      row.className = "acc-row";
      row.innerHTML = `<span class="set-label">${it.l}</span>`;
      if (it.type === "switch") {
        row.insertAdjacentHTML("beforeend", `<span class="switch"><input type="checkbox"><span class="switch-slider"></span></span>`);
        const i = row.querySelector("input"); i.checked = P_(it.k);
        i.onchange = () => { S[it.k] = i.checked; saveS(); if (it.k === "online" && me) setupPresence(me.uid); };
      } else if (it.type === "select") {
        const i = document.createElement("select"); i.className = "set-select";
        it.o.forEach(([v, t_]) => i.add(new Option(t_, v)));
        i.value = P_(it.k); i.onchange = () => { S[it.k] = i.value; saveS(); };
        row.appendChild(i);
      } else if (it.type === "range") {
        const i = document.createElement("input"); i.type = "range"; i.min = it.min; i.max = it.max; i.value = P_(it.k);
        i.oninput = () => { S[it.k] = +i.value; applySettings(); }; i.onchange = saveS;
        row.appendChild(i);
      } else if (it.type === "info") {
        row.insertAdjacentHTML("beforeend", `<span class="acc-val">${it.value()}</span>`);
      } else {
        row.type = "button"; row.onclick = it.run;
        row.insertAdjacentHTML("beforeend", `<span class="set-chevron">${svgI('<path d="m9 18 6-6-6-6"/>')}</span>`);
      }
      d.appendChild(row);
    });
    box.appendChild(d);
  });
  const norm = x => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  box.querySelector("input[type=search]").oninput = e => {
    const q = norm(e.target.value.trim());
    box.querySelectorAll(".acc").forEach(d => {
      let n = 0;
      d.querySelectorAll(".acc-row").forEach(r => { const ok = norm(r.firstElementChild.textContent).includes(q); r.classList.toggle("hidden", !ok); if (ok) n++; });
      d.classList.toggle("hidden", !n); d.open = !!q && n > 0;
    });
  };
}

// ----- Kont -----
async function editBio() {
  const cur = (await get(ref(db, "users/" + me.uid + "/bio"))).val() || "";
  const v = prompt("Bio ou (maks 140 karaktè)", cur);
  if (v !== null) { await set(ref(db, "users/" + me.uid + "/bio"), v.slice(0, 140)); toast("Bio a sove"); }
}

// ----- Bloke -----
const blockedMap = () => readJson("qelix-blocked", {});
function isBlocked(uid) { return !!blockedMap()[uid]; }
async function blockUser() {
  const u = clean(prompt("@username pou bloke"));
  if (!u) return;
  const uid = await uidFromUsername(u);
  if (!uid || uid === me.uid) return toast(t("not_found"));
  const m = blockedMap(); m[uid] = u;
  localStorage.setItem("qelix-blocked", JSON.stringify(m));
  renderConvoList(); loadSuggestions(); toast("@" + u + " bloke");
}
function unblockUser() {
  const m = blockedMap(), names = Object.values(m);
  if (!names.length) return toast("Ou pa bloke pèsonn");
  const u = clean(prompt("Moun ou bloke: " + names.join(", ") + "\n@username pou debloke"));
  Object.keys(m).forEach(k => { if (m[k] === u) delete m[k]; });
  localStorage.setItem("qelix-blocked", JSON.stringify(m));
  renderConvoList(); loadSuggestions();
}

// ----- Ekspòte -----
async function exportChats() {
  let out = "";
  for (const c of CONVOS) {
    out += `\n=== @${c.username} ===\n`;
    (await get(ref(db, "messages/" + chatId(me.uid, c.uid)))).forEach(ch => {
      const m = ch.val();
      out += `[${new Date(m.ts).toLocaleString()}] ${m.from === me.uid ? "Mwen" : "@" + c.username}: ${m.type === "voice" ? "(nòt vokal)" : m.text}\n`;
    });
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([out], { type: "text/plain" }));
  a.download = "qelix-chat.txt"; a.click();
}

// ----- Son ak vibrasyon -----
let audioCtx = null;
document.addEventListener("pointerdown", () => {
  if (!audioCtx && window.AudioContext) audioCtx = new AudioContext();
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
});
function quiet() {
  if (!P_("dnd")) return false;
  const h = new Date().getHours(), a = +P_("dndFrom"), b = +P_("dndTo");
  return a <= b ? h >= a && h < b : h >= a || h < b;
}
function beep(notes) {
  if (!audioCtx || !P_("volume")) return;
  notes.forEach((f, i) => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain(), at = audioCtx.currentTime + i * 0.12;
    o.frequency.value = f; g.gain.setValueAtTime(P_("volume") / 400, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.11);
    o.connect(g).connect(audioCtx.destination); o.start(at); o.stop(at + 0.12);
  });
}
const buzz = p => { if (P_("vibrate") && navigator.vibrate) navigator.vibrate(p); };
let ringInt = null;
function startRing() {
  stopRing();
  if (quiet()) return;
  const one = () => { if (!incCall) return stopRing(); if (P_("ring")) beep([784, 988, 1175]); buzz([300, 150, 300]); };
  ringInt = setInterval(one, 1800); setTimeout(one, 0);
}
function stopRing() { clearInterval(ringInt); if (navigator.vibrate) navigator.vibrate(0); }

// ----- Konfimasyon lekti -----
const EYE = svgI('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>');
let readListener = null, peerRead = 0;
function paintReads() {
  document.querySelectorAll("#msg-scroll .bubble.mine").forEach(el => {
    const time = el.querySelector(".bubble-time");
    const seen = P_("receipts") && +el.dataset.ts <= peerRead;
    const eye = time.querySelector(".eye");
    if (seen && !eye) time.insertAdjacentHTML("beforeend", `<span class="eye">${EYE}</span>`);
    if (!seen && eye) eye.remove();
  });
}
function watchReads(peer) {
  if (readListener) readListener();
  peerRead = 0;
  readListener = onValue(ref(db, "reads/" + chatId(me.uid, peer.uid) + "/" + peer.uid), s => { peerRead = s.val() || 0; paintReads(); });
}
function markRead(ts) {
  if (!currentPeer || document.hidden || !P_("receipts") || !ts) return;
  set(ref(db, "reads/" + chatId(me.uid, currentPeer.uid) + "/" + me.uid), ts).catch(() => {});
}

// ----- PIN, vèwou, flou -----
async function hashPin(p) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("qelix:" + p));
  return Array.from(new Uint8Array(h), x => x.toString(16).padStart(2, "0")).join("");
}
async function setPin() {
  if (localStorage.getItem("qelix-pin")) {
    if (confirm("Retire kòd PIN nan?")) { localStorage.removeItem("qelix-pin"); toast("PIN nan retire"); }
    return;
  }
  const p = prompt("Chwazi yon PIN 4 chif");
  if (p === null) return;
  if (!/^\d{4}$/.test(p)) return toast("Fòk se 4 chif");
  localStorage.setItem("qelix-pin", await hashPin(p)); toast("PIN nan aktive");
}
function lockApp() {
  if (!localStorage.getItem("qelix-pin") || $("lock")) return;
  const d = document.createElement("div");
  d.id = "lock";
  d.innerHTML = `<div class="set-ic">${svgI('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>')}</div><p>Antre PIN ou</p><input type="password" inputmode="numeric" maxlength="4" autocomplete="off"><button type="button">Mwen bliye PIN nan (dekonekte)</button>`;
  document.body.appendChild(d);
  const i = d.querySelector("input");
  i.oninput = async () => {
    if (i.value.length < 4) return;
    if (await hashPin(i.value) === localStorage.getItem("qelix-pin")) d.remove();
    else { i.value = ""; toast("PIN pa kòrèk"); }
  };
  d.querySelector("button").onclick = async () => { localStorage.removeItem("qelix-pin"); await signOut(auth); d.remove(); };
  i.focus();
}
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (hiddenAt && +P_("autolock") && Date.now() - hiddenAt >= P_("autolock") * 60000) lockApp();
  if (!document.hidden) document.body.classList.remove("blurred");
  else if (P_("privacyBlur")) document.body.classList.add("blurred");
});
window.addEventListener("blur", () => { if (P_("privacyBlur")) document.body.classList.add("blurred"); });
window.addEventListener("focus", () => document.body.classList.remove("blurred"));

async function startSettings() {
  const log = readJson("qelix-logins", []); log.unshift(Date.now());
  localStorage.setItem("qelix-logins", JSON.stringify(log.slice(0, 10)));
  try {
    const s = await get(ref(db, "settings/" + me.uid));
    if (s.exists()) { S = s.val(); localStorage.setItem("qelix-settings", JSON.stringify(S)); }
  } catch (e) {}
  applySettings(); buildCenter(); setupPresence(me.uid);
}
applySettings();
buildCenter();
lockApp();

$("new-chat-btn").onclick = () => $("search-input").focus();

// ----- Pwofil mwen -----
async function openMyProfile() {
  const d = (await get(ref(db, "users/" + me.uid))).val() || {};
  $("mp-img").dataset.uid = me.uid;
  $("mp-img").src = me.photo || avatarUrl(me.username);
  $("mp-name").textContent = d.name || "Ajoute non ou";
  $("mp-bio").textContent = d.bio || "Ajoute enfòmasyon";
  $("mp-user").textContent = "@" + me.username;
  $("mp-uid").textContent = me.uid9 || "--------";
  $("mp-link").textContent = d.link || "Ajoute yon lyen";
  $("my-profile").classList.remove("hidden");
}
async function editField(key, question, max, check) {
  const cur = (await get(ref(db, "users/" + me.uid + "/" + key))).val() || "";
  let v = prompt(question, cur);
  if (v === null) return;
  v = v.trim().slice(0, max);
  if (v && check && !check(v)) return toast("Sa pa valab");
  try {
    await set(ref(db, "users/" + me.uid + "/" + key), v || null);
    if (key === "name") { me.name = v; showMyName(); }
    toast("Sove");
  } catch (e) { console.warn(e); toast("Pa rive sove"); }
  openMyProfile();
}
function showMyName() {
  $("me-name").textContent = $("settings-name").textContent = me.name || "@" + me.username;
}
$("mp-back").onclick = () => $("my-profile").classList.add("hidden");
$("mp-cam").onclick = () => $("settings-photo-input").click();
$("mp-name-row").onclick = () => editField("name", "Non ou (maks 30 lèt)", 30);
$("mp-bio-row").onclick = () => editField("bio", "Enfòmasyon sou ou (maks 140)", 140);
$("mp-link-row").onclick = () => editField("link", "Lyen ou (li dwe kòmanse ak https://)", 200, v => /^https?:\/\/\S+$/i.test(v));
$("mp-user-row").onclick = () => toast("@ a sèvi pou konekte, li pa ka chanje");
$("mp-uid-row").onclick = () => copyText(me.uid9, t("uid_copied"));
$("me-block-btn").onclick = openMyProfile;
document.querySelector(".settings-profile").onclick = e => { if (!e.target.closest("button")) openMyProfile(); };

/* ===== Kat Biyografi Sekrè ===== */
{
  const BIO = {
    fr: { role: "Fondateur & Architecte Visionnaire de Qelix", k1: "STATUT", v1: "CRÉATEUR OFFICIEL", k2: "SYSTÈME", v2: "QELIX OS v2.0", k3: "SÉCURITÉ", v3: "CHIFFREMENT QUANTIQUE",
      text: "Conçu par Houston Ashley Davilmard, Qelix est né d'une vision claire : repousser les limites de la communication numérique. Passionné par l'innovation technologique et le design futuriste, j'ai imaginé cet espace pour offrir une expérience fluide, ultra-sécurisée et esthétique où chaque connexion devient instantanée. Bienvenue dans le futur de la messagerie." },
    en: { role: "Founder & Visionary Architect of Qelix", k1: "STATUS", v1: "OFFICIAL CREATOR", k2: "SYSTEM", v2: "QELIX OS v2.0", k3: "SECURITY", v3: "QUANTUM ENCRYPTION",
      text: "Designed by Houston Ashley Davilmard, Qelix was born from a clear vision: to push the limits of digital communication. Passionate about technological innovation and futuristic design, I imagined this space to offer a smooth, ultra-secure and elegant experience where every connection becomes instant. Welcome to the future of messaging." },
    ht: { role: "Fondatè & Achitèk Vizyonè Qelix", k1: "ESTATI", v1: "KREYATÈ OFISYÈL", k2: "SISTÈM", v2: "QELIX OS v2.0", k3: "SEKIRITE", v3: "CHIFRAJ KWANTIK",
      text: "Se Houston Ashley Davilmard ki konsevwa Qelix, ki fèt ak yon vizyon klè: pouse limit kominikasyon dijital la pi lwen. Kòm mwen pasyone pou inovasyon teknolojik ak konsepsyon futurist, mwen imajine espas sa a pou ofri yon eksperyans fliyid, ultra an sekirite e byen bèl, kote chak koneksyon fèt touswit. Byenvini nan lavni mesajri a." }
  };
  const box = document.getElementById("bio"), out = document.getElementById("bio-type");
  let timer = 0, last = 0, lastEl = null;
  const show = lang => {
    clearInterval(timer);
    box.querySelectorAll("[data-bio]").forEach(e => e.textContent = BIO[lang][e.dataset.bio]);
    box.querySelectorAll("[data-l]").forEach(b => b.setAttribute("aria-pressed", b.dataset.l === lang));
    let i = 0; out.textContent = "";
    timer = setInterval(() => { out.textContent = BIO[lang].text.slice(0, ++i); if (i >= BIO[lang].text.length) clearInterval(timer); }, 24);
  };
  const close = () => { clearInterval(timer); box.classList.add("hidden"); };
  document.addEventListener("pointerup", e => {
    const el = e.target.closest(".logo-wrap, .logo-qelix, .bio-mini");
    if (!el) return;
    const now = Date.now();
    if (el === lastEl && now - last < 400) {
      last = 0;
      el.classList.add("bio-pulse");
      setTimeout(() => { el.classList.remove("bio-pulse"); box.classList.remove("hidden"); show("fr"); }, 600);
    } else { last = now; lastEl = el; }
  });
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-l]");
    if (b) show(b.dataset.l);
    if (e.target === box || e.target.closest("#bio-x")) close();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
}

// ===== Ajou: medya, bloke, je modpas, 5 lang, rekoneksyon =====
const ico = p => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

// Tout ansyen sesyon dekonekte yon sèl fwa
auth.authStateReady().then(() => {
  if (!localStorage.getItem("qelix-relogin-2")) { localStorage.setItem("qelix-relogin-2", "1"); signOut(auth); }
});

// Je pou wè modpas
["auth-password", "auth-confirm"].forEach(id => {
  const inp = $(id), box = document.createElement("div"), b = document.createElement("button");
  box.className = "pw-box"; inp.before(box); box.append(inp, b);
  b.type = "button"; b.className = "pw-eye"; b.innerHTML = EYE; b.setAttribute("aria-label", "Montre modpas");
  b.onclick = () => { const show = inp.type === "password"; inp.type = show ? "text" : "password"; b.classList.toggle("on", show); };
});

// 5 lang anplis (ekran koneksyon)
const K = ["auth_sub","tab_login","tab_register","label_password","label_confirm","btn_auth","setup_title","setup_continue"];
const MORE = {
  pt: ["Português", "Comunicação futurista em tempo real.", "Entrar", "Registrar", "Senha", "Confirmar senha", "Entrar no Qelix", "Personalize seu perfil", "Continuar"],
  de: ["Deutsch", "Futuristische Kommunikation in Echtzeit.", "Anmelden", "Registrieren", "Passwort", "Passwort bestätigen", "Bei Qelix anmelden", "Profil anpassen", "Weiter"],
  it: ["Italiano", "Comunicazione futurista in tempo reale.", "Accedi", "Registrati", "Password", "Conferma password", "Accedi a Qelix", "Personalizza il profilo", "Continua"],
  zh: ["中文", "面向未来的实时通讯。", "登录", "注册", "密码", "确认密码", "登录 Qelix", "设置个人资料", "继续"],
  ar: ["العربية", "تواصل مستقبلي في الوقت الفعلي.", "دخول", "تسجيل", "كلمة المرور", "تأكيد كلمة المرور", "الدخول إلى Qelix", "خصص ملفك", "متابعة"]
};
for (const [code, [name, ...v]] of Object.entries(MORE)) {
  I18N[code] = { ...I18N.fr, ...Object.fromEntries(K.map((k, i) => [k, v[i]])) };
  ["lang-select", "set-lang"].forEach(id => $(id).add(new Option(name, code)));
}
LANG = localStorage.getItem("qelix-lang") || "kr";
applyLang();

// Foto ak videyo nan chat
const pick = document.createElement("input"), clip = document.createElement("button");
pick.type = "file"; pick.accept = "image/*,video/*"; pick.hidden = true;
clip.type = "button"; clip.className = "icon-btn"; clip.title = "Foto oswa videyo";
clip.innerHTML = ico('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4-4L6 21"/>');
$("msg-input").before(clip, pick);
clip.onclick = () => pick.click();
const readData = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
pick.onchange = async () => {
  const f = pick.files[0], peer = currentPeer; pick.value = "";
  if (!f || !peer) return;
  if (isBlocked(peer.uid)) return toast("Ou bloke moun sa a");
  const video = f.type.startsWith("video/");
  if (video && f.size > MAX_VIDEO) return toast("Videyo a twò gwo (maks 5 MB)");
  try {
    toast("M ap voye fichye a...");
    const data = video ? await readData(f) : await fileToBase64(f, 1280, 0.8);
    const msg = { from: me.uid, to: peer.uid, type: video ? "video" : "image", media: data, ts: Date.now() };
    await push(ref(db, "messages/" + chatId(me.uid, peer.uid)), msg);
    const upd = { lastMsg: video ? "Videyo" : "Foto", lastVoice: false, lastTs: msg.ts, lastFrom: me.uid };
    update(ref(db, "userChats/" + me.uid + "/" + peer.uid), upd);
    update(ref(db, "userChats/" + peer.uid + "/" + me.uid), { ...upd, username: me.username });
  } catch (e) { toast("Fichye a pa pase. Eseye ankò."); }
};
const oldBubble = renderBubble;
renderBubble = m => {
  if (!m.media || !["image", "video"].includes(m.type)) return oldBubble(m);
  const d = oldBubble({ ...m, type: "text", text: "" });
  const el = document.createElement(m.type === "video" ? "video" : "img");
  if (String(m.media).startsWith("data:" + m.type + "/")) el.src = m.media;
  el.className = "bubble-media"; el.controls = true;
  d.prepend(el); return d;
};

// Voye pi vit: pulsasyon sou bouton an
$("send-btn").addEventListener("click", () => $("send-btn").animate([{ transform: "scale(.8)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], 180));

// Pwofil: apèl odyo, videyo, bloke
const bar = document.createElement("div"); bar.className = "pv-actions";
bar.innerHTML = `<button id="pv-audio">${ico('<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.7 2.8a2 2 0 0 1-.5 2L8.1 9.9a16 16 0 0 0 6 6l1.4-1.3a2 2 0 0 1 2-.4l2.8.7a2 2 0 0 1 1.7 2z"/>')}<span>Odyo</span></button>
<button id="pv-video">${ico('<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3"/>')}<span>Videyo</span></button>
<button id="pv-block">${ico('<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>')}<span></span></button>`;
$("pv-msg").after(bar);
const oldProfile = openProfile;
openProfile = async (uid, username) => {
  await oldProfile(uid, username);
  const label = () => bar.querySelector("#pv-block span").textContent = isBlocked(uid) ? "Debloke" : "Bloke";
  label();
  const call = kind => { if (isBlocked(uid)) return toast("Ou bloke moun sa a"); $("pv-msg").click(); $(kind).click(); };
  bar.querySelector("#pv-audio").onclick = () => call("call-btn");
  bar.querySelector("#pv-video").onclick = () => call("video-btn");
  bar.querySelector("#pv-block").onclick = () => {
    const m = blockedMap(); m[uid] ? delete m[uid] : m[uid] = username;
    localStorage.setItem("qelix-blocked", JSON.stringify(m));
    label(); renderConvoList(); loadSuggestions();
  };
};


// ===== Kat biyografi sekrè =====
const BIO = {
  fr: ["Français", "Conçu par Houston Ashley Davilmard, Qelix est né d'une vision claire : repousser les limites de la communication numérique. Passionné par l'innovation technologique et le design futuriste, j'ai imaginé cet espace pour offrir une expérience fluide, ultra-sécurisée et esthétique où chaque connexion devient instantanée. Bienvenue dans le futur de la messagerie."],
  en: ["English", "Designed by Houston Ashley Davilmard, Qelix was born from a clear vision: to push the limits of digital communication. Passionate about technological innovation and futuristic design, I imagined this space to offer a smooth, ultra-secure and elegant experience where every connection becomes instant. Welcome to the future of messaging."],
  kr: ["Kreyòl", "Se Houston Ashley Davilmard ki kreye Qelix, ki soti nan yon vizyon klè: pouse limit kominikasyon dijital la pi lwen. Kòm mwen pasyone pou inovasyon teknolojik ak design futurist, mwen imajine espas sa a pou ofri yon eksperyans fliyid, ultra-sekirize e bèl kote chak koneksyon vin enstantane. Byenveni nan lavni mesajri a."]
};
const star = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 9 : 11.5, a = i * Math.PI / 8; return (12 + r * Math.cos(a)).toFixed(1) + "," + (12 + r * Math.sin(a)).toFixed(1); }).join(" ");
const holo = document.createElement("div");
holo.className = "holo hidden";
holo.innerHTML = `<div class="holo-card" role="dialog" aria-modal="true">
<button class="holo-x" aria-label="Fèmen">${ico('<path d="M18 6 6 18M6 6l12 12"/>')}</button>
<div class="holo-langs">${Object.entries(BIO).map(([k, v]) => `<button data-l="${k}">${v[0]}</button>`).join("")}</div>
<div class="holo-av">${ico('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')}</div>
<h2>HOUSTON ASHLEY DAVILMARD <span class="holo-badge"><svg viewBox="0 0 24 24" width="24" height="24" aria-label="Verifye"><polygon points="${star}" fill="#1d9bf0" stroke="#1d9bf0" stroke-linejoin="round"/><path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></h2>
<p class="holo-title">Fondateur &amp; Architecte Visionnaire de Qelix</p>
<p class="holo-bio"><span></span><i></i></p>
<div class="holo-tags">${[["STATUT : CRÉATEUR OFFICIEL", '<path d="m12 3 3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L3 10l6-1z"/>'], ["SYSTÈME : QELIX OS v2.0", '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4"/>'], ["SÉCURITÉ : CHIFFREMENT QUANTIQUE", '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>']].map(([x, p]) => `<span>${ico(p)}${x}</span>`).join("")}</div></div>`;
document.body.append(holo);
let typer;
function typeBio(l) {
  clearInterval(typer);
  const out = holo.querySelector(".holo-bio span"), text = BIO[l][1];
  let n = 0; out.textContent = "";
  typer = setInterval(() => { out.textContent = text.slice(0, ++n); if (n >= text.length) clearInterval(typer); }, 22);
}
const closeHolo = () => { clearInterval(typer); holo.classList.add("hidden"); };
holo.onclick = e => {
  if (e.target === holo || e.target.closest(".holo-x")) return closeHolo();
  const b = e.target.closest("[data-l]"); if (b) typeBio(b.dataset.l);
};
let lastTap = 0;
document.addEventListener("pointerup", e => {
  const logo = e.target.closest(".logo-wrap, .logo-qelix, .app-title, .header-titles");
  if (!logo) return;
  const now = Date.now();
  if (now - lastTap > 400) { lastTap = now; return; }
  lastTap = 0;
  logo.animate([{ filter: "drop-shadow(0 0 0 #22d3ee)" }, { filter: "drop-shadow(0 0 24px #22d3ee)", transform: "scale(1.12)" }, { filter: "drop-shadow(0 0 0 #22d3ee)" }], 450);
  setTimeout(() => { holo.classList.remove("hidden"); typeBio("fr"); }, 350);
});
