"""Test artifact activation in temporary directories; no VM, builds or browser."""
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile


class DeploymentTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="eatinghalal-artifact-")
        self.addCleanup(self.temporary.cleanup)
        self.directory = Path(self.temporary.name).resolve()
        self.runtime = self.directory / "runtime"
        self.releases = self.runtime / "releases"
        self.releases.mkdir(parents=True)
        self.runtime.chmod(0o755)
        self.releases.chmod(0o755)
        self.tools = self.directory / "tools"
        self.tools.mkdir()
        self.expected = "a" * 40
        self.previous = "releases/" + "b" * 40 + "-" + "c" * 12
        previous_directory = self.runtime / self.previous
        previous_directory.mkdir()
        (previous_directory / "application.jar").write_bytes(b"previous-jar")
        self.active = self.runtime / "current"
        self.active.symlink_to(self.previous)
        self.incoming = self.runtime / "incoming" / self.expected
        self.incoming.mkdir(parents=True)
        with zipfile.ZipFile(self.incoming / "application.jar", "w") as archive:
            archive.writestr("META-INF/MANIFEST.MF", "Manifest-Version: 1.0\n")
        self.digest = hashlib.sha256((self.incoming / "application.jar").read_bytes()).hexdigest()
        (self.incoming / "COMMIT").write_text(self.expected + "\n")
        (self.incoming / "SHA256SUMS").write_text(self.digest + "  application.jar\n")
        self.log = self.directory / "service.log"
        self.command("flock", 'exit "${TEST_LOCK_BUSY:-0}"')
        self.command("curl", 'exit "${TEST_HEALTH_FAIL:-0}"')
        self.command("sleep", "exit 0")
        self.command("ss", 'echo "LISTEN pid=${TEST_LISTENER_PID:-123},fd=9"')
        self.command("systemctl", '''
case "$1" in
  show)
    case "$3" in
      --property=User) echo "${TEST_SERVICE_USER:-application}" ;;
      --property=MainPID) echo 123 ;;
    esac ;;
  is-active) exit 0 ;;
  restart|stop)
    echo "$*" >> "$TEST_SERVICE_LOG"
    if [ "${TEST_RESTART_FAIL:-0}" = 1 ] && [ ! -f "$TEST_SERVICE_LOG.once" ]; then
      touch "$TEST_SERVICE_LOG.once"
      exit 1
    fi ;;
esac
''')
        if sys.platform == "darwin":
            # Production uses GNU coreutils; adapt their flags for local macOS tests.
            self.python_command("stat", 'value=os.stat(sys.argv[-1]); print(value.st_uid if "%u" in sys.argv else format(value.st_mode & 0o7777,"o"))')
            self.python_command("mv", 'paths=[value for value in sys.argv[1:] if not value.startswith("-")]; os.replace(paths[0],paths[1])')
            self.python_command("realpath", 'print(os.path.realpath(sys.argv[-1]))')
            self.python_command("sha256sum", 'path=sys.argv[-1]; print(hashlib.sha256(open(path,"rb").read()).hexdigest()+"  "+path)')

    def command(self, name, body):
        path = self.tools / name
        path.write_text("#!/bin/sh\n" + body + "\n")
        path.chmod(0o755)

    def python_command(self, name, body):
        path = self.tools / name
        path.write_text("#!" + sys.executable + "\nimport os,sys,hashlib\n" + body + "\n")
        path.chmod(0o755)

    def activate(self, commit=None, **settings):
        environment = {**os.environ, "PATH": str(self.tools) + os.pathsep + os.environ["PATH"],
                       "DEPLOY_HEALTH_ATTEMPTS": "1", "TEST_SERVICE_LOG": str(self.log), **settings}
        script = Path(__file__).resolve().parents[2] / "deploy/activate-release.sh"
        return subprocess.run(["bash", str(script), str(self.runtime), commit or self.expected],
                              env=environment, text=True, capture_output=True, timeout=15)

    def assert_previous(self):
        self.assertEqual(self.previous, os.readlink(self.active))
        self.assertEqual(b"previous-jar", (self.active / "application.jar").read_bytes())

    def test_valid_artifact_activates_exact_commit_without_build_tools(self):
        result = self.activate()
        self.assertEqual(0, result.returncode, result.stderr)
        self.assertEqual(self.expected, (self.active / "COMMIT").read_text().strip())
        self.assertFalse(self.incoming.exists())
        self.assertEqual(2, len(list(self.releases.iterdir())))

    def test_corrupted_upload_keeps_previous_release(self):
        (self.incoming / "application.jar").write_bytes(b"corrupted")
        result = self.activate()
        self.assertNotEqual(0, result.returncode)
        self.assertIn("checksum mismatch", result.stderr)
        self.assert_previous()
        self.assertFalse(self.log.exists())

    def test_wrong_commit_marker_is_rejected(self):
        (self.incoming / "COMMIT").write_text("f" * 40)
        result = self.activate()
        self.assertNotEqual(0, result.returncode)
        self.assertIn("does not match", result.stderr)
        self.assert_previous()

    def test_manifest_cannot_name_another_file(self):
        (self.incoming / "SHA256SUMS").write_text(self.digest + "  ../../.env\n")
        result = self.activate()
        self.assertNotEqual(0, result.returncode)
        self.assertIn("Invalid release checksum", result.stderr)
        self.assert_previous()

    def test_failed_health_check_rolls_back(self):
        result = self.activate(TEST_HEALTH_FAIL="1")
        self.assertNotEqual(0, result.returncode)
        self.assert_previous()
        self.assertEqual(2, len(self.log.read_text().splitlines()))

    def test_restart_failure_rolls_back(self):
        result = self.activate(TEST_RESTART_FAIL="1")
        self.assertNotEqual(0, result.returncode)
        self.assert_previous()
        self.assertEqual(2, len(self.log.read_text().splitlines()))

    def test_unrelated_process_on_port_8080_is_not_success(self):
        result = self.activate(TEST_LISTENER_PID="999")
        self.assertNotEqual(0, result.returncode)
        self.assert_previous()

    def test_failed_first_activation_stops_service(self):
        self.active.unlink()
        result = self.activate(TEST_HEALTH_FAIL="1")
        self.assertNotEqual(0, result.returncode)
        self.assertFalse(self.active.is_symlink())
        self.assertIn("stop eatinghalal.service", self.log.read_text())

    def test_old_releases_are_pruned_after_success(self):
        (self.releases / ("d" * 40 + "-" + "e" * 12)).mkdir()
        result = self.activate()
        self.assertEqual(0, result.returncode, result.stderr)
        self.assertEqual(2, len(list(self.releases.iterdir())))

    def test_redeploy_keeps_the_previous_distinct_release(self):
        result = self.activate()
        self.assertEqual(0, result.returncode, result.stderr)
        self.incoming.mkdir(parents=True)
        for name in ["application.jar", "COMMIT", "SHA256SUMS"]:
            (self.incoming / name).write_bytes((self.active / name).read_bytes())
        result = self.activate()
        self.assertEqual(0, result.returncode, result.stderr)
        self.assertEqual(self.previous, os.readlink(self.runtime / "previous"))
        self.assertEqual(2, len(list(self.releases.iterdir())))

    def test_lock_symlink_is_rejected(self):
        victim = self.runtime / "keep"
        victim.write_text("unchanged")
        (self.runtime / "deployment.lock").symlink_to(victim)
        result = self.activate()
        self.assertNotEqual(0, result.returncode)
        self.assertEqual("unchanged", victim.read_text())

    def test_current_directory_is_not_overwritten(self):
        self.active.unlink()
        self.active.mkdir()
        result = self.activate()
        self.assertNotEqual(0, result.returncode)
        self.assertTrue(self.active.is_dir())

    def test_concurrent_activation_is_refused(self):
        result = self.activate(TEST_LOCK_BUSY="1")
        self.assertNotEqual(0, result.returncode)
        self.assertIn("already running", result.stderr)
        self.assert_previous()

    def test_symlink_upload_is_rejected(self):
        marker = self.incoming / "COMMIT"
        marker.unlink()
        marker.symlink_to(self.runtime / "private-file")
        result = self.activate()
        self.assertNotEqual(0, result.returncode)
        self.assert_previous()

    def test_group_writable_runtime_is_rejected(self):
        self.runtime.chmod(0o775)
        result = self.activate()
        self.assertNotEqual(0, result.returncode)
        self.assertIn("disallow group/other writes", result.stderr)

    def test_application_cannot_run_as_root(self):
        result = self.activate(TEST_SERVICE_USER="root")
        self.assertNotEqual(0, result.returncode)
        self.assertIn("unprivileged", result.stderr)

    def test_invalid_commit_argument_is_rejected(self):
        result = self.activate(commit="not-a-commit; echo unexpected")
        self.assertNotEqual(0, result.returncode)
        self.assertIn("Usage", result.stderr)
        self.assertFalse(self.log.exists())


if __name__ == "__main__":
    unittest.main()
