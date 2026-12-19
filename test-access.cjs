const { test } = require("node:test");
const assert = require("node:assert/strict");
const { access, current } = require("./access");
const memory = new Map();
const dispatch = access(
  (k, d) => memory.get(k) || d,
  (k, v) => memory.set(k, v),
);
test("Android account creation, password verification, expiry and revocation", async () => {
  const req = { method: "POST", headers: {} };
  const res = {
    setHeader(k, v) {
      if (k === "Set-Cookie") req.headers.cookie = v.split(";")[0];
    },
  };
  const call = (path, body, status = 200) =>
    dispatch(req, res, "/api/" + path, body, (data, code = 200) => {
      assert.equal(code, status);
      return data;
    });
  const user = {
    username: "demo-client",
    password: require("node:crypto").randomUUID(),
  };
  const rows = await call("accounts", user);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].hash, undefined);
  assert.ok(!JSON.stringify([...memory.values()]).includes(user.password));
  await call("accounts", user, 409);
  await call("login", { ...user, password: "wrongpassword" }, 401);
  assert.equal(current(req), undefined);
  await call("login", user);
  assert.equal(current(req).username, user.username);
  current(req).until = 0;
  assert.equal(current(req), undefined);
  await call("login", user);
  await call("logout", {});
  assert.equal(current(req), undefined);
  await call("login", user);
  await call("delete", { id: rows[0].id });
  assert.equal(current(req), undefined);
  await call("login", user, 401);
});
