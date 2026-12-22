from pathlib import Path
import hashlib
import os
import re
import secrets
import socket
import subprocess
import sys
import tempfile
from urllib.parse import quote

BASELINE = "cd54394db44dbb11302c7b02c910a76c67f12016"
evidence = Path(sys.argv[4]).resolve(strict=True)
repo = Path(sys.argv[1]).resolve(strict=True)
node = Path(sys.argv[2]).resolve(strict=True)
bin_dir = Path(sys.argv[3]).resolve(strict=True)
modules = Path(sys.argv[5]).resolve(strict=True)
target = "n36_completion_qa"
role = "n36_completion_fixture"
bootstrap = "n36_completion_bootstrap"
passwords = [secrets.token_hex(24), secrets.token_hex(24)]
jwt_fixture = secrets.token_hex(32)
env = {name: value for name, value in os.environ.items()
       if not name.upper().startswith(("PG", "SUPABASE_", "RENDER_", "DOTENV_", "N36_", "GIT_"))
       and name.upper() not in {"DATABASE_URL", "JWT_SECRET", "JWT_EXPIRES_IN", "NODE_OPTIONS", "NODE_PATH"}}
logs = []
schema_hash = ""
runtime_code = None

def log(line):
    logs.append(line)
    (evidence / "environment.log").write_text("\n".join(logs) + "\n", encoding="utf-8")
    print(line, flush=True)

def redact(data):
    for value in [*passwords, jwt_fixture]:
        data = data.replace(value.encode("ascii"), b"[redacted]")
    return data

def run(args, cwd, config, *, payload=None, limit=150):
    # A PostgreSQL child on Windows can inherit a stdout pipe and keep it open.
    with tempfile.TemporaryFile(mode="w+b") as out:
        result = subprocess.run(
            args, cwd=cwd, env=config, input=payload,
            stdin=subprocess.DEVNULL if payload is None else None,
            stdout=out, stderr=subprocess.STDOUT,
            creationflags=subprocess.CREATE_NO_WINDOW, timeout=limit,
        )
        out.seek(0)
        return result.returncode, redact(out.read())

def checked(label, args, cwd, config, *, payload=None):
    status, data = run(args, cwd, config, payload=payload)
    if status:
        (evidence / "setup-error.log").write_bytes(data)
        raise RuntimeError(f"{label} failed with exit {status}; inspect setup-error.log")
    return data

def git(*args):
    return subprocess.check_output(["git", "-C", str(repo), *args], env=env)

with tempfile.TemporaryDirectory(prefix="n36-completion-pg-") as directory:
    root = Path(directory).resolve(strict=True)
    assert root.parent == Path(tempfile.gettempdir()).resolve()
    assert root.name.startswith("n36-completion-pg-")
    backend = repo / "backend"
    assert not (backend / ".env").exists()
    assert (modules / "pg/package.json").is_file()
    assert git("rev-parse", "HEAD").decode().strip() == BASELINE
    schema_hash = hashlib.sha256((backend / "db/schema.sql").read_bytes()).hexdigest()
    log(f"Baseline: {BASELINE}")
    log(f"Candidate schema SHA-256: {schema_hash}")
    node_version = checked("read Node version", [node, "--version"], backend, env).decode().strip()
    pg_version = checked("read PostgreSQL version", [bin_dir / "pg_ctl.exe", "--version"], backend, env).decode().strip()
    log(f"Node {node_version}; {pg_version}")
    assert node_version == "v20.20.2"
    with socket.socket() as lease:
        lease.bind(("127.0.0.1", 0))
        port = lease.getsockname()[1]
    assert 49152 <= port <= 65535
    pgdata = root / "data"
    passfile = root / "bootstrap.pw"
    passfile.write_text(passwords[0] + "\n", encoding="ascii")

    try:
        checked("initialize new cluster", [
            bin_dir / "initdb.exe", "-D", pgdata, "-U", bootstrap, "--auth=scram-sha-256",
            "--locale=C", "--encoding=UTF8", "--pwfile=" + str(passfile),
        ], backend, env)
        passfile.unlink()
        checked("start isolated PostgreSQL", [
            bin_dir / "pg_ctl.exe", "start", "-w", "-t", "30", "-D", pgdata, "-l",
            root / "postgres.log", "-o", f"-h 127.0.0.1 -p {port}",
        ], backend, env)
        psql = [bin_dir / "psql.exe", "-X", "-v", "ON_ERROR_STOP=1", "-h", "127.0.0.1",
                "-p", str(port), "-U", bootstrap]
        bootstrap_env = env | {"PGPASSWORD": passwords[0], "PGSSLMODE": "disable"}
        identity_sql = (
            "SELECT current_database(),current_user,inet_server_addr(),inet_server_port(),"
            "pg_get_userbyid(datdba) FROM pg_database WHERE datname=current_database()"
        )
        identity_raw = checked("verify new cluster bootstrap", psql + ["-A", "-t", "-d", "postgres", "-c", identity_sql],
                               backend, bootstrap_env)
        assert identity_raw.decode().strip() == f"postgres|{bootstrap}|127.0.0.1|{port}|{bootstrap}"
        checked("create fixture database and login", psql + ["-d", "postgres"], backend, bootstrap_env,
                payload=(f"CREATE ROLE {role} LOGIN NOSUPERUSER PASSWORD '{passwords[1]}';\n"
                         f"CREATE DATABASE {target};\n").encode("ascii"))
        fresh = psql + ["-d", target]
        legacy = psql + ["-d", "n36_completion_migration"]
        checked("create disposable legacy database", psql + ["-d", "postgres", "-c",
                "CREATE DATABASE n36_completion_migration"], backend, bootstrap_env)
        checked("fresh schema", fresh + ["-f", backend / "db/schema.sql"], backend, bootstrap_env)
        checked("legacy schema", legacy, backend, bootstrap_env,
                payload=git("show", f"{BASELINE}:backend/db/schema.sql"))
        checked("legacy seed", legacy, backend, bootstrap_env,
                payload=git("show", f"{BASELINE}:backend/db/seed.sql"))
        checked("add one legacy scoped QA voucher", legacy + ["-c",
            "INSERT INTO ma_giam_gia (ma,loai_giam,gia_tri,tu_luc,den_luc,so_luot_toi_da,chi_nhanh_id) "
            "SELECT 'QA-LEGACY-SCOPE','SO_TIEN',1000,now(),now()+interval '1 day',1,min(id) FROM chi_nhanh"],
            backend, bootstrap_env)
        names = checked("enumerate legacy tables", legacy + ["-A", "-t", "-c",
            "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename"],
            backend, bootstrap_env).decode().splitlines()
        assert len(names) == 19 and all(re.fullmatch(r"[a-z_]+", name) for name in names)
        def snapshot():
            queries = []
            for name in names:
                ignored = {"ma_giam_gia": "phien_ban_cau_hinh",
                           "chi_tiet_don_tuy_chon": "so_luong_topping"}.get(name, "_none")
                queries.append(f"SELECT '{name}', count(*), encode(digest(coalesce(string_agg(row, chr(10) ORDER BY row),''),'sha256'),'hex') "
                               f"FROM (SELECT (to_jsonb(t)-'{ignored}')::text AS row FROM public.{name} t) AS items")
            return checked("read migration digest", legacy + ["-A", "-t"], backend, bootstrap_env,
                           payload=(" UNION ALL ".join(queries) + " ORDER BY 1;").encode())
        before = snapshot()
        old_count = checked("count legacy voucher scopes", legacy + ["-A", "-t", "-c",
            "SELECT count(*) FILTER (WHERE chi_nhanh_id IS NULL), count(*) FILTER (WHERE chi_nhanh_id IS NOT NULL) FROM ma_giam_gia"],
            backend, bootstrap_env)
        migration = backend / "db/migrations/20261223-voucher-scope-topping.sql"
        checked("apply migration to disposable legacy database", legacy + ["-f", migration], backend, bootstrap_env)
        after = snapshot()
        assert before == after
        (evidence / "migration-snapshot.txt").write_bytes(b"Table|row count|SHA-256 (before = after)\n" + after)
        oracle = (
            "SELECT (SELECT count(*) FROM ma_giam_gia_chi_nhanh),"
            "(SELECT count(*) FROM chi_tiet_don_tuy_chon WHERE so_luong_topping <> 1),"
            "(SELECT count(*) FROM ma_giam_gia WHERE phien_ban_cau_hinh <> 0),"
            "(SELECT count(*) FROM pg_tables WHERE schemaname='public');"
        )
        verified = checked("verify defaults and table count", legacy + ["-A", "-t", "-c", oracle], backend, bootstrap_env)
        assert verified.decode().strip() == "0|0|0|20"
        constraints = (
            "SELECT conname, contype, convalidated FROM pg_constraint "
            "WHERE conname IN ('uq_voucher_cn_moc','fk_voucher_cn_moc','ck_voucher_cn_bo_sung',"
            "'ma_giam_gia_chi_nhanh_pkey','ma_giam_gia_chi_nhanh_chi_nhanh_id_fkey',"
            "'ck_ctdtc_so_luong_topping') ORDER BY conname"
        )
        migrated_constraints = checked("verify migrated foreign keys and checks",
            legacy + ["-A","-t","-c",constraints], backend, bootstrap_env)
        fresh_constraints = checked("verify fresh foreign keys and checks",
            fresh + ["-A","-t","-c",constraints], backend, bootstrap_env)
        assert fresh_constraints == migrated_constraints
        assert len(migrated_constraints.splitlines()) == 6
        assert all(line.endswith(b'|t') for line in migrated_constraints.splitlines())
        (evidence / 'migration-constraints.txt').write_bytes(migrated_constraints)
        checked("apply T01 in QA", legacy + ["-f", backend / "db/migrations/20261214-t01-order-code.sql"],
                backend, bootstrap_env)
        t01 = checked("verify T01 metadata", legacy + ["-A", "-t", "-c",
            "SELECT position('format' in column_default)>0 AND position('lpad' in column_default)=0 "
            "FROM information_schema.columns WHERE table_name='don_hang' AND column_name='ma_don'"], backend, bootstrap_env)
        assert t01.decode().strip() == 't'
        log("Migration legacy 19/19 table digests unchanged; 20 tables after migration.")
        log(f"Legacy vouchers global/scoped: {old_count.decode().strip()}; extra scopes 0; all historic toppings quantity 1.")
        log("T01 applied and DEFAULT checked on disposable migration DB.")
        fixture_grants = (
            f"GRANT USAGE ON SCHEMA public TO {role};\n"
            f"GRANT SELECT ON ALL TABLES IN SCHEMA public TO {role};\n"
            f"GRANT INSERT ON chi_nhanh, nguoi_dung, ban, ca_lam, nhom_mon, mon, mon_chi_nhanh, "
            f"topping, mon_topping, ma_giam_gia, ma_giam_gia_chi_nhanh, don_hang, "
            f"chi_tiet_don, chi_tiet_don_tuy_chon, don_hang_log TO {role};\n"
            f"GRANT UPDATE ON ca_lam, chi_nhanh, mon, ma_giam_gia, mon_chi_nhanh TO {role};\n"
            f"GRANT UPDATE (bi_khoa) ON nguoi_dung TO {role};\n"
            f"GRANT DELETE ON ma_giam_gia_chi_nhanh TO {role};\n"
            f"GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO {role};\n"
        ).encode("ascii")
        for database in [fresh, legacy]:
            checked("limit grants to the disposable database", database, backend, bootstrap_env,
                    payload=fixture_grants)
        qa_env = env | {
            "DATABASE_URL": f"postgresql://{role}:{quote(passwords[1])}@127.0.0.1:{port}/{target}",
            "JWT_SECRET": jwt_fixture, "PGSSL": "disable", "PGAPPNAME": "n36_completion_http",
            "PGOPTIONS": "-c timezone=Asia/Ho_Chi_Minh -c statement_timeout=20000",
            "NODE_PATH": str(modules), "N36_FINAL_BACKEND_QA": "1", "N36_FINAL_BACKEND_QA_PORT": str(port),
        }
        log(f"New PostgreSQL loopback instance: 127.0.0.1:{port}/{target}; test role {role} (NOSUPERUSER).")
        log("Executed: node --test --test-concurrency=1 --test-reporter=tap test/final-completion.integration.test.js")
        runtime_code, tap = run([node, "--test", "--test-concurrency=1", "--test-reporter=tap",
                                 backend / "test/final-completion.integration.test.js"], backend, qa_env)
        (evidence / "runtime.tap").write_bytes(tap)
        for line in tap.decode("utf-8", "replace").splitlines():
            if re.match(r"^(# (tests|pass|fail|cancelled|skipped)|not ok )", line):
                log(line)
        log(f"Fresh schema test exit code: {runtime_code}")
        migration_env = qa_env | {
            "DATABASE_URL": f"postgresql://{role}:{quote(passwords[1])}@127.0.0.1:{port}/n36_completion_migration",
            "PGAPPNAME": "n36_completion_migration_http",
            "N36_FINAL_BACKEND_QA": "0",
            "N36_FINAL_BACKEND_MIGRATION_SMOKE": "1",
        }
        log("Executed: node --test --test-concurrency=1 --test-reporter=tap test/final-migration-smoke.integration.test.js")
        smoke_code, smoke_tap = run([node, "--test", "--test-concurrency=1", "--test-reporter=tap",
            backend / "test/final-migration-smoke.integration.test.js"], backend, migration_env)
        (evidence / "migration-smoke.tap").write_bytes(smoke_tap)
        for line in smoke_tap.decode("utf-8", "replace").splitlines():
            if re.match(r"^(# (tests|pass|fail|cancelled|skipped)|not ok )", line):
                log(line)
        log(f"Migrated schema smoke exit code: {smoke_code}")
        runtime_code = runtime_code or smoke_code
    finally:
        if (pgdata / "postmaster.pid").is_file():
            checked("stop disposable PostgreSQL", [bin_dir / "pg_ctl.exe", "stop", "-w", "-t",
                    "45", "-m", "smart", "-D", pgdata], backend, env)
        assert not (pgdata / "postmaster.pid").exists()
        with socket.socket() as verify:
            verify.settimeout(2)
            assert verify.connect_ex(("127.0.0.1", port)) != 0, "private PostgreSQL port is still open"
        log("PostgreSQL stopped and private loopback port verified closed.")

assert not root.exists()
log("Disposable PostgreSQL directory removed.")
raise SystemExit(runtime_code if runtime_code is not None else 1)
