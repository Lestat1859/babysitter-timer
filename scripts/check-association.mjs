import assert from "node:assert/strict";
import { createRequire } from "node:module";
const load = createRequire(new URL("../functions/index.cjs", import.meta.url));
for (const key of [
  "FIREBASE_DATABASE_EMULATOR_HOST",
  "FIREBASE_AUTH_EMULATOR_HOST",
])
  assert.match(process.env[key], /^(localhost|127\.0\.0\.1):\d+$/);
process.env.FIREBASE_CONFIG = JSON.stringify({
  projectId: "demo-timer",
  databaseURL: "https://demo-timer-default-rtdb.firebaseio.com",
});
const { associateProfile, removeProfile } = load("./index.cjs");
const db = load("firebase-admin/database").getDatabase();
const auth = load("firebase-admin/auth").getAuth();
const data = {
  uid: "sam",
  email: "sam@example.org",
  role: "user",
  isActive: true,
};
const associate = (uid, fields = data) =>
  associateProfile.run({ auth: { uid }, data: fields });
try {
  await db.ref("access/manager").set({ role: "admin", isActive: true });
  await assert.rejects(associate("user"), { code: "permission-denied" });
  await assert.rejects(associate("manager"), { code: "failed-precondition" });
  await auth.createUser({ uid: data.uid, email: data.email });
  await assert.rejects(
    associate("manager", { ...data, email: "wrong@example.org" }),
    { code: "failed-precondition" },
  );
  await associate("manager");
  await assert.rejects(associate("manager"), { code: "aborted" });
  assert.equal((await db.ref("access/sam/createdBy").get()).val(), "manager");
  const remove = (uid, caller = "manager") =>
    removeProfile.run({ auth: { uid: caller }, data: { uid } });
  await assert.rejects(remove("manager"), { code: "invalid-argument" });
  await assert.rejects(remove("sam", "sam"), { code: "permission-denied" });
  for (const path of ["sessions/first", "PriceTimeInterval/first"]) {
    await db.ref(path).set({ userId: "sam" });
    await assert.rejects(remove("sam"), { code: "failed-precondition" });
    assert.ok((await db.ref(path).get()).exists());
    await db.ref(path).remove();
  }
  await remove("sam");
  assert.equal((await db.ref("access/sam").get()).exists(), false);
  assert.equal((await auth.getUser("sam")).uid, "sam");
  console.log("Association et retrait OK");
} finally {
  await load("firebase-admin/app").deleteApp(
    load("firebase-admin/app").getApp(),
  );
}
