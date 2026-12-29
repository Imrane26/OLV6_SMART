import os
import subprocess
import unittest
from unittest.mock import patch

from ci import deploy_local, publish, verify


class PipelineTests(unittest.TestCase):
    def test_local_deploy_uses_published_tag_and_checks_gateway(self):
        with patch.dict(os.environ, {"RELEASE_TAG": "local-olv6-ci-test"}, clear=True), \
                patch.object(deploy_local.subprocess, "run") as run:
            deploy_local.main()
        commands = [call.args[0] for call in run.call_args_list]
        self.assertIn("--no-build", commands[1])
        self.assertIn("olv6-release-local", commands[1])
        self.assertIn("localhost:5000/olv6/worker:local-olv6-ci-test", commands[-1])
        self.assertIn("olv6-release-local_default", commands[-1])

    def test_local_deploy_rejects_invalid_tag(self):
        with patch.dict(os.environ, {"RELEASE_TAG": "latest"}, clear=True), \
                patch.object(deploy_local.subprocess, "run") as run:
            with self.assertRaises(SystemExit):
                deploy_local.main()
            run.assert_not_called()

    def test_local_publication_pushes_all_validated_images_without_login(self):
        settings = {"CI_IMAGE_PREFIX": "olv6-ci-test", "IMAGE_NAMESPACE": "localhost:5000/olv6",
                    "RELEASE_TAG": "local-test"}
        with patch.dict(os.environ, settings, clear=True), patch.object(publish.subprocess, "run") as run:
            publish.main()
        commands = [call.args[0] for call in run.call_args_list]
        expected = []
        for kind in ("java", "worker", "mesh"):
            target = f"localhost:5000/olv6/{kind}:local-test"
            expected.extend([["docker", "tag", f"olv6-ci-test-{kind}:local", target],
                             ["docker", "push", target]])
        self.assertEqual(commands, expected)

    def test_publish_uses_validated_images_and_hides_password(self):
        settings = {"CI_IMAGE_PREFIX": "olv6-ci-test", "IMAGE_NAMESPACE": "ghcr.io/demo/olv6",
                    "RELEASE_TAG": "abc123", "REGISTRY_USER": "user",
                    "REGISTRY_PASSWORD": "secret"}
        with patch.dict(os.environ, settings, clear=True), patch.object(publish.subprocess, "run") as run:
            publish.main()
        calls = run.call_args_list
        self.assertEqual(calls[0].args[0][:2], ["docker", "login"])
        self.assertEqual(calls[0].kwargs["input"], "secret")
        self.assertEqual(len(calls), 7)
        for call in calls[1:]:
            self.assertNotIn("REGISTRY_PASSWORD", call.kwargs["env"])

    def test_isolated_stack_is_cleaned_after_success(self):
        with patch.dict(os.environ, {"CI_IMAGE_PREFIX": "olv6-ci-test", "REQUIRE_TRIVY": "false"}), \
                patch.object(verify.subprocess, "run") as run:
            verify.main()
        commands = [call.args[0] for call in run.call_args_list]
        self.assertTrue(any("build" in cmd for cmd in commands))
        self.assertTrue(any("ci-check" in cmd for cmd in commands))
        self.assertIn("down", commands[-1])
        self.assertIn("--volumes", commands[-1])
        self.assertTrue(all(call.kwargs["env"]["CI_IMAGE_PREFIX"] == "olv6-ci-test"
                            for call in run.call_args_list))

    def test_failure_still_cleans_stack(self):
        commands = []

        def run(command, **kwargs):
            commands.append(command)
            if "up" in command:
                raise subprocess.CalledProcessError(1, command)
            return subprocess.CompletedProcess(command, 0, stdout="")

        with patch.dict(os.environ, {"CI_IMAGE_PREFIX": "olv6-ci-test", "REQUIRE_TRIVY": "false"}), \
                patch.object(verify.subprocess, "run", side_effect=run):
            with self.assertRaises(subprocess.CalledProcessError):
                verify.main()
        self.assertIn("logs", commands[-2])
        self.assertIn("down", commands[-1])

    def test_rejects_non_ci_project(self):
        with patch.dict(os.environ, {"CI_IMAGE_PREFIX": "microservices"}), \
                patch.object(verify.subprocess, "run") as run:
            with self.assertRaises(SystemExit):
                verify.main()
            run.assert_not_called()


if __name__ == "__main__":
    unittest.main()
