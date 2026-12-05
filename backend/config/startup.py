import os
import sys


MIGRATION_LOCK_ID = 904170517


def _startup_migrations_enabled():
    value = os.getenv("RUN_MIGRATIONS_ON_STARTUP", "true").strip().lower()
    return value not in {"0", "false", "no", "off"}


def run_startup_migrations():
    if not _startup_migrations_enabled():
        return

    from django.core.management import call_command
    from django.db import connection

    verbosity = int(os.getenv("STARTUP_MIGRATION_VERBOSITY", "1"))

    if connection.vendor != "postgresql":
        call_command("migrate", interactive=False, verbosity=verbosity)
        return

    with connection.cursor() as cursor:
        cursor.execute("SELECT pg_advisory_lock(%s)", [MIGRATION_LOCK_ID])

    try:
        call_command("migrate", interactive=False, verbosity=verbosity)
    except Exception as exc:
        print(f"Startup migration failed: {exc}", file=sys.stderr)
        raise
    finally:
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_unlock(%s)", [MIGRATION_LOCK_ID])
