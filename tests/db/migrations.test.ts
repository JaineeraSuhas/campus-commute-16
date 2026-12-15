// Runs every Supabase migration in an in-process Postgres (PGlite) with small stand-ins for
// Supabase's auth/storage/pg_net, then checks the security and booking rules from the outside,
// the same way a browser using the public key would hit them.
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

const MIGRATIONS = join(__dirname, "../../supabase/migrations");

const STUBS = `
CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text, raw_user_meta_data jsonb DEFAULT '{}'::jsonb);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
CREATE SCHEMA storage;
CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
CREATE TABLE storage.objects (id uuid DEFAULT gen_random_uuid(), bucket_id text, name text);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql AS $$ SELECT string_to_array(name, '/') $$;
CREATE SCHEMA extensions;
CREATE PUBLICATION supabase_realtime;
CREATE SCHEMA net;
CREATE TABLE net.calls (url text, headers jsonb, body jsonb);
CREATE FUNCTION net.http_post(url text, body jsonb DEFAULT NULL, params jsonb DEFAULT '{}', headers jsonb DEFAULT '{}', timeout_milliseconds int DEFAULT 5000)
  RETURNS bigint LANGUAGE plpgsql AS $$ BEGIN INSERT INTO net.calls VALUES (url, headers, body); RETURN 1; END $$;
GRANT USAGE ON SCHEMA public, auth, storage, net TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated;
`;

let pg: PGlite;

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ADMIN = uid(1), DRIVER = uid(2), RIDER = uid(3), RIDER2 = uid(4), NEWBIE = uid(5);

async function asUser<T>(id: string | null, fn: () => Promise<T>): Promise<T> {
  await pg.exec(id ? `SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${id}',false);` : `SET ROLE anon; SELECT set_config('request.jwt.claim.sub','',false);`);
  try { return await fn(); } finally { await pg.exec("RESET ROLE; SELECT set_config('request.jwt.claim.sub','',false);"); }
}
const rows = async (sql: string, params: unknown[] = []) => (await pg.query(sql, params)).rows as any[];
const fails = async (p: Promise<unknown>) => { let e: any; try { await p; } catch (x) { e = x; } return e as Error | undefined; };
const future = (h = 48) => new Date(Date.now() + h * 3600_000).toISOString();

async function newRide(driver = DRIVER, seats = 3, price = 40) {
  const r = await asUser(driver, () => pg.query(
    `INSERT INTO rides (driver_id, origin, destination, departure_time, price_per_seat, total_seats, available_seats)
     VALUES ($1,'Campus A','Campus B',$2,$3,$4,999) RETURNING *`, [driver, future(), price, seats]));
  return r.rows[0];
}

beforeAll(async () => {
  pg = new PGlite();
  await pg.exec(STUBS);
  for (const f of readdirSync(MIGRATIONS).filter((x) => x.endsWith(".sql")).sort()) {
    // Supabase platform extensions (pg_graphql, vault, pg_net...) do not exist in PGlite; the
    // stubs above stand in for the ones the app uses.
    const sql = readFileSync(join(MIGRATIONS, f), "utf8")
      .replace(/DROP EXTENSION[^;]*;/gi, "")
      .replace(/CREATE EXTENSION[^;]*;/gi, "")
      .replace(/COMMENT ON EXTENSION[^;]*;/gi, "");
    await pg.exec(sql);
  }
  await pg.exec("SET search_path TO public, extensions; SET row_security = on;"); // the pg_dump migration blanks/disables these
  for (const [id, mail, name] of [[ADMIN, "admin@college.edu", "Admin"], [DRIVER, "driver@college.edu", "Dina Driver"], [RIDER, "rider@college.edu", "Ravi Rider"], [RIDER2, "rider2@college.edu", "Rita Rider"]] as const) {
    await pg.query(`INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ($1,$2,$3)`, [id, mail, JSON.stringify({ full_name: name })]);
  }
  await pg.exec(`UPDATE user_roles SET role='admin' WHERE user_id='${ADMIN}'`);
  await pg.exec(`INSERT INTO driver_verifications (user_id, status) VALUES ('${DRIVER}','approved')`);
}, 120_000);

describe("signup", () => {
  it("creates a profile, private profile and role for a new user", async () => {
    expect((await rows(`SELECT full_name FROM profiles WHERE id=$1`, [DRIVER]))[0].full_name).toBe("Dina Driver");
    expect((await rows(`SELECT email FROM profile_private WHERE user_id=$1`, [DRIVER]))[0].email).toBe("driver@college.edu");
    expect((await rows(`SELECT role FROM user_roles WHERE user_id=$1`, [DRIVER]))[0].role).toBe("user");
  });

  it("enforces the college email allow-list when one is set", async () => {
    await pg.exec(`UPDATE app_settings SET value='["college.edu"]' WHERE key='allowed_email_domains'`);
    expect(await fails(pg.query(`INSERT INTO auth.users (id,email) VALUES ($1,'x@gmail.com')`, [NEWBIE]))).toBeTruthy();
    expect(await fails(pg.query(`INSERT INTO auth.users (id,email) VALUES ($1,'x@evilcollege.edu')`, [NEWBIE]))).toBeTruthy();
    expect(await fails(pg.query(`INSERT INTO auth.users (id,email) VALUES ($1,'x@cs.college.edu')`, [NEWBIE]))).toBeUndefined();
    await pg.exec(`DELETE FROM auth.users WHERE id='${NEWBIE}'; UPDATE app_settings SET value='[]' WHERE key='allowed_email_domains'`);
  });
});

describe("privacy", () => {
  it("hides email and phone from other users and from the public", async () => {
    await asUser(RIDER, () => pg.query(`UPDATE profile_private SET phone='9999999999' WHERE user_id=$1`, [RIDER]));
    const other = await asUser(DRIVER, async () => (await pg.query(`SELECT * FROM profile_private WHERE user_id=$1`, [RIDER])).rows);
    expect(other).toHaveLength(0);
    const self = await asUser(RIDER, async () => (await pg.query(`SELECT phone FROM profile_private WHERE user_id=$1`, [RIDER])).rows);
    expect(self[0].phone).toBe("9999999999");
    const admin = await asUser(ADMIN, async () => (await pg.query(`SELECT * FROM profile_private`)).rows);
    expect(admin.length).toBeGreaterThanOrEqual(4);
    expect(await fails(asUser(null, () => pg.query(`SELECT * FROM profile_private`)))).toBeUndefined(); // RLS hides rows rather than erroring
    expect(await asUser(null, async () => (await pg.query(`SELECT * FROM profile_private`)).rows)).toHaveLength(0);
  });

  it("no longer exposes contact columns on the public profiles table", async () => {
    expect(await fails(asUser(DRIVER, () => pg.query(`SELECT email FROM profiles`)))).toBeTruthy();
    expect(await fails(asUser(DRIVER, () => pg.query(`SELECT phone FROM profiles`)))).toBeTruthy();
    expect((await asUser(DRIVER, async () => (await pg.query(`SELECT full_name FROM profiles`)).rows)).length).toBeGreaterThan(1);
  });

  it("hides profiles from signed-out visitors", async () => {
    expect(await asUser(null, async () => (await pg.query(`SELECT * FROM profiles`)).rows)).toHaveLength(0);
  });

  it("does not let anyone read the private config", async () => {
    expect(await fails(asUser(RIDER, () => pg.query(`SELECT * FROM app_private.config`)))).toBeTruthy();
  });
});

describe("posting rides", () => {
  it("refuses drivers who are not approved", async () => {
    const e = await fails(newRide(RIDER));
    expect(e?.message).toMatch(/verification/i);
  });

  it("forces available seats to equal total seats and rejects past departures", async () => {
    const ride = await newRide(DRIVER, 4);
    expect(ride.available_seats).toBe(4);
    const e = await fails(asUser(DRIVER, () => pg.query(
      `INSERT INTO rides (driver_id, origin, destination, departure_time, price_per_seat, total_seats, available_seats) VALUES ($1,'a','b',now() - interval '1 hour',10,2,2)`, [DRIVER])));
    expect(e?.message).toMatch(/future/i);
  });

  it("ignores a driver editing available_seats directly", async () => {
    const ride = await newRide(DRIVER, 3);
    await asUser(DRIVER, () => pg.query(`UPDATE rides SET available_seats=8 WHERE id=$1`, [ride.id]));
    expect((await rows(`SELECT available_seats FROM rides WHERE id=$1`, [ride.id]))[0].available_seats).toBe(3);
  });
});

describe("a user cannot approve their own driver verification", () => {
  it("rejects self-approval", async () => {
    await pg.exec(`INSERT INTO driver_verifications (user_id, status) VALUES ('${RIDER2}','pending')`);
    const e = await fails(asUser(RIDER2, () => pg.query(`UPDATE driver_verifications SET status='approved' WHERE user_id=$1`, [RIDER2])));
    expect(e).toBeTruthy();
    expect((await rows(`SELECT status FROM driver_verifications WHERE user_id=$1`, [RIDER2]))[0].status).toBe("pending");
    await pg.exec(`DELETE FROM driver_verifications WHERE user_id='${RIDER2}'`);
  });
});

describe("booking", () => {
  it("computes the price on the server and takes a seat", async () => {
    const ride = await newRide(DRIVER, 3, 55);
    const b = (await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1, 2)`, [ride.id]))).rows[0];
    expect(Number(b.total_price)).toBe(110);
    expect(b.status).toBe("confirmed");
    expect((await rows(`SELECT available_seats FROM rides WHERE id=$1`, [ride.id]))[0].available_seats).toBe(1);
  });

  it("refuses to overbook", async () => {
    const ride = await newRide(DRIVER, 2);
    await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1, 2)`, [ride.id]));
    const e = await fails(asUser(RIDER2, () => pg.query(`SELECT * FROM book_ride($1, 1)`, [ride.id])));
    expect(e?.message).toMatch(/seats/i);
    expect((await rows(`SELECT available_seats FROM rides WHERE id=$1`, [ride.id]))[0].available_seats).toBe(0);
  });

  it("blocks booking your own ride, double booking and signed-out booking", async () => {
    const ride = await newRide(DRIVER, 3);
    expect((await fails(asUser(DRIVER, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id]))))?.message).toMatch(/own ride/i);
    await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id]));
    const dup: any = await fails(asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id])));
    expect(dup?.message).toMatch(/already/i);
    expect(await fails(asUser(null, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id])))).toBeTruthy();
  });

  it("cannot be done by writing to the bookings table directly", async () => {
    const ride = await newRide(DRIVER, 3);
    const e = await fails(asUser(RIDER, () => pg.query(
      `INSERT INTO bookings (ride_id, passenger_id, seats_booked, total_price, status) VALUES ($1,$2,1,0.01,'confirmed')`, [ride.id, RIDER])));
    expect(e).toBeTruthy();
    const b = (await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id]))).rows[0];
    expect(await fails(asUser(RIDER, () => pg.query(`UPDATE bookings SET total_price=0 WHERE id=$1`, [b.id])))).toBeTruthy();
  });

  it("gives seats back on cancel, allows rebooking, and only the owner can cancel", async () => {
    const ride = await newRide(DRIVER, 2);
    const b = (await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1, 2)`, [ride.id]))).rows[0];
    expect(await fails(asUser(RIDER2, () => pg.query(`SELECT * FROM cancel_booking($1)`, [b.id])))).toBeTruthy();
    await asUser(RIDER, () => pg.query(`SELECT * FROM cancel_booking($1, 'plans changed')`, [b.id]));
    expect((await rows(`SELECT available_seats FROM rides WHERE id=$1`, [ride.id]))[0].available_seats).toBe(2);
    expect(await fails(asUser(RIDER, () => pg.query(`SELECT * FROM cancel_booking($1)`, [b.id])))).toBeTruthy();
    const again = (await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1, 1)`, [ride.id]))).rows[0];
    expect(again.status).toBe("confirmed");
    expect((await rows(`SELECT available_seats FROM rides WHERE id=$1`, [ride.id]))[0].available_seats).toBe(1);
  });

  it("stops the driver lowering total seats below what is booked", async () => {
    const ride = await newRide(DRIVER, 3);
    await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1, 2)`, [ride.id]));
    expect(await fails(asUser(DRIVER, () => pg.query(`UPDATE rides SET total_seats=1 WHERE id=$1`, [ride.id])))).toBeTruthy();
    await asUser(DRIVER, () => pg.query(`UPDATE rides SET total_seats=5 WHERE id=$1`, [ride.id]));
    expect((await rows(`SELECT available_seats FROM rides WHERE id=$1`, [ride.id]))[0].available_seats).toBe(3);
  });

  it("cancels every booking when the driver cancels the ride", async () => {
    const ride = await newRide(DRIVER, 3);
    await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id]));
    await asUser(DRIVER, () => pg.query(`UPDATE rides SET status='cancelled' WHERE id=$1`, [ride.id]));
    expect((await rows(`SELECT status FROM bookings WHERE ride_id=$1`, [ride.id]))[0].status).toBe("cancelled");
    const n = await rows(`SELECT 1 FROM notifications WHERE user_id=$1 AND type='cancellation' AND related_ride_id=$2`, [RIDER, ride.id]);
    expect(n.length).toBe(1);
  });
});

describe("notifications and email", () => {
  it("never blocks a booking when email is not configured, and still notifies the driver in-app", async () => {
    const ride = await newRide(DRIVER, 3);
    await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id]));
    const n = await rows(`SELECT message FROM notifications WHERE user_id=$1 AND related_ride_id=$2 AND type='booking'`, [DRIVER, ride.id]);
    expect(n[0].message).toContain("Ravi Rider");
  });

  it("sends the webhook secret header once configured, and survives a failing mail service", async () => {
    await pg.exec(`INSERT INTO app_private.config VALUES ('functions_url','https://example.supabase.co/functions/v1'),('webhook_secret','s3cret')`);
    await pg.exec(`DELETE FROM net.calls`);
    const ride = await newRide(DRIVER, 3);
    await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id]));
    const calls = await rows(`SELECT * FROM net.calls`);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls[0].url).toBe("https://example.supabase.co/functions/v1/send-notification-email");
    expect(calls[0].headers["x-webhook-secret"]).toBe("s3cret");

    await pg.exec(`CREATE OR REPLACE FUNCTION net.http_post(url text, body jsonb DEFAULT NULL, params jsonb DEFAULT '{}', headers jsonb DEFAULT '{}', timeout_milliseconds int DEFAULT 5000) RETURNS bigint LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'mail service down'; END $$;`);
    const ride2 = await newRide(DRIVER, 3);
    const b = (await asUser(RIDER2, () => pg.query(`SELECT * FROM book_ride($1)`, [ride2.id]))).rows[0];
    expect(b.status).toBe("confirmed");
  });

  it("can be switched off from settings", async () => {
    await pg.exec(`CREATE OR REPLACE FUNCTION net.http_post(url text, body jsonb DEFAULT NULL, params jsonb DEFAULT '{}', headers jsonb DEFAULT '{}', timeout_milliseconds int DEFAULT 5000) RETURNS bigint LANGUAGE plpgsql AS $$ BEGIN INSERT INTO net.calls VALUES (url, headers, body); RETURN 1; END $$;`);
    await pg.exec(`UPDATE app_settings SET value='false' WHERE key='email_notifications'; DELETE FROM net.calls`);
    const ride = await newRide(DRIVER, 3);
    await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id]));
    expect(await rows(`SELECT * FROM net.calls`)).toHaveLength(0);
    await pg.exec(`UPDATE app_settings SET value='true' WHERE key='email_notifications'`);
  });
});

describe("SOS", () => {
  it("notifies admins and the driver of the ride", async () => {
    const ride = await newRide(DRIVER, 3);
    await asUser(RIDER, () => pg.query(`SELECT * FROM book_ride($1)`, [ride.id]));
    await asUser(RIDER, () => pg.query(`INSERT INTO sos_alerts (user_id, ride_id, latitude, longitude) VALUES ($1,$2,12.97,77.59)`, [RIDER, ride.id]));
    const adminN = await rows(`SELECT message FROM notifications WHERE user_id=$1 AND type='sos'`, [ADMIN]);
    expect(adminN[0].message).toContain("Ravi Rider");
    expect(adminN[0].message).toContain("google.com/maps?q=12.97,77.59");
    expect((await rows(`SELECT 1 FROM notifications WHERE user_id=$1 AND type='sos'`, [DRIVER])).length).toBe(1);
  });
});

describe("other rules", () => {
  it("lets users change only is_read on their notifications", async () => {
    const mine = (await rows(`SELECT id FROM notifications WHERE user_id=$1 LIMIT 1`, [DRIVER]))[0];
    await asUser(DRIVER, () => pg.query(`UPDATE notifications SET is_read=true WHERE id=$1`, [mine.id]));
    expect(await fails(asUser(DRIVER, () => pg.query(`UPDATE notifications SET message='hacked' WHERE id=$1`, [mine.id])))).toBeTruthy();
  });

  it("limits what a regular user can do to app settings", async () => {
    expect(await fails(asUser(RIDER, () => pg.query(`UPDATE app_settings SET value='["evil.com"]' WHERE key='allowed_email_domains'`)))).toBeUndefined();
    expect((await rows(`SELECT value FROM app_settings WHERE key='allowed_email_domains'`))[0].value).toEqual([]);
    await asUser(ADMIN, () => pg.query(`UPDATE app_settings SET value='["college.edu"]' WHERE key='allowed_email_domains'`));
    expect((await rows(`SELECT value FROM app_settings WHERE key='allowed_email_domains'`))[0].value).toEqual(["college.edu"]);
  });
});
