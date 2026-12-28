// Adaptateur en mémoire chargé uniquement par le serveur de captures.
const mode = new URLSearchParams(location.search).get("profil");
function profile(uid, role) {
  return {
    uid,
    email: uid + "@example.com",
    role,
    isActive: mode !== "pending" && mode !== "disabled",
    pending: mode === "pending",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
  };
}
const users = {
  lea: profile("lea", "user"),
  camille: profile("camille", "admin"),
};
const scenario = new URLSearchParams(location.search).get("scenario");
if (["approval", "disabledAfterLoad", "promotedAfterLoad"].includes(scenario)) {
  users.zoe = { ...profile("zoe", "user"), pending: true, isActive: false };
  users.ancien = { ...profile("ancien", "user"), isActive: false };
  delete users.ancien.pending;
}
const currentUser = mode === "admin" ? users.camille : mode ? users.lea : null;
export const firebaseAuth = {
  currentUser,
  signOut: async () => location.replace("/login"),
  onAuthStateChanged(callback) {
    callback(currentUser);
    return () => {};
  },
};
export const firebaseDatabase = {},
  fireBaseAnalytics = {};
export function logEvent() {}
export function ref(_, path) {
  return path;
}
export { ref as child };
export const query = (path) => path,
  equalTo = query,
  orderByChild = query;
const sessions = Object.fromEntries(
  [5, 12, 19].map((day) => [
    "s" + day,
    {
      arrivalDate: new Date(2026, 11, day, 18),
      departureDate: new Date(2026, 11, day, 21, 30),
      userId: "lea",
      userEmail: users.lea.email,
    },
  ]),
);
if (scenario === "overnight") {
  sessions.night = {
    ...sessions.s19,
    arrivalDate: new Date(2025, 5, 5, 22),
    departureDate: new Date(2025, 5, 6, 2),
  };
}
export async function set(path, data) {
  if (scenario !== "overnight" || path !== "/sessions/night") unsupported();
  sessions.night = data;
}
const data = {
  access: users,
  "/sessions": mode === "empty" ? null : sessions,
  "PriceTimeInterval/": {
    demo: { begin: "2026-01-01", price: 12, userId: "lea" },
  },
  "access/lea": mode === "denied" ? null : users.lea,
  "access/camille": users.camille,
};
if (scenario === "legacyRates") {
  data["PriceTimeInterval/"] = {
    legacy: { begin: new Date(2026, 11, 1).getTime(), end: new Date(2026, 11, 31).getTime(), price: 11 },
    current: { begin: "2026-12-19T00:00:00.000Z", price: 15, userId: "lea" },
  };
}
if (scenario === "monthly") {
  sessions.november = {
    ...sessions.s5,
    arrivalDate: new Date(2026, 10, 5, 18),
    departureDate: new Date(2026, 10, 5, 20),
  };
  sessions.s5.departureDate = new Date(2026, 11, 10, 21, 30);
}
if (scenario === "rates") {
  data["PriceTimeInterval/"] = {
    general: { begin: "2026-01-01", price: 12 },
    individual: {
      begin: "2026-12-19",
      end: "2026-12-19",
      price: 15,
      userId: "lea",
    },
  };
}
if (scenario === "dates") {
  data["PriceTimeInterval/"].demo.begin = "2026-04-05";
  data["PriceTimeInterval/"].demo.end = "2027-05-04";
}
if (scenario === "seconds") {
  sessions.s19.departureDate = new Date(2026, 11, 19, 21, 0, 25);
  sessions.s12.departureDate = new Date(2026, 11, 12, 19);
  delete sessions.s5;
  data["PriceTimeInterval/"] = {
    general: { begin: "2026-01-01", price: 12 },
    individual: { begin: "2026-12-19", price: 10.15, userId: "lea" },
  };
}
export async function runTransaction(path, change) {
  if (path !== "access/zoe") unsupported();
  if (scenario === "disabledAfterLoad") users.zoe.pending = false;
  if (scenario === "promotedAfterLoad")
    Object.assign(users.zoe, { pending: false, role: "admin", isActive: true });
  const next = change({ ...users.zoe });
  if (next !== undefined) users.zoe = next;
  return {
    committed: next !== undefined,
    snapshot: snapshot("zoe", users.zoe),
  };
}
export function serverTimestamp() {
  return Date.now();
}
function snapshot(key, value) {
  return {
    key,
    exists: () => value != null,
    val: () => value,
    forEach(callback) {
      Object.entries(value).forEach(([k, v]) => callback(snapshot(k, v)));
    },
  };
}
export async function get(path) {
  return snapshot(path, data[path]);
}
export function onValue(path, callback) {
  callback(snapshot(path.split("/").pop(), data[path]));
  return () => {};
}
function unsupported() {
  throw Error("Captures en lecture seule");
}
export {
  unsupported as update,
  unsupported as push,
  unsupported as remove,
  unsupported as signOut,
  unsupported as createUserWithEmailAndPassword,
  unsupported as signInWithEmailAndPassword,
};
