import importlib.util
import tempfile
import unittest
from pathlib import Path

SCRIPT_PATH = Path(__file__).parents[1] / "scripts" / "download.py"
SPEC = importlib.util.spec_from_file_location("civitai_red_download", SCRIPT_PATH)
assert SPEC and SPEC.loader
# The helper is intentionally standalone, so tests load it from its skill path.
download = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(download)


class ParseInputTests(unittest.TestCase):
    def test_accepts_numeric_version_id(self):
        self.assertEqual(download.parse_input("1240288"), ("version", 1240288))

    def test_extracts_version_from_model_page(self):
        self.assertEqual(
            download.parse_input("https://civitai.red/models/140272/example?modelVersionId=1240288"),
            ("version", 1240288),
        )

    def test_model_page_without_version_uses_model_id(self):
        self.assertEqual(download.parse_input("https://civitai.red/models/140272/example"), ("model", 140272))

    def test_rejects_other_domains_and_http(self):
        for value in ("https://example.com/models/1", "http://civitai.red/models/1"):
            with self.assertRaises(download.DownloadError):
                download.parse_input(value)


class SelectionTests(unittest.TestCase):
    def test_prefers_unique_primary_file(self):
        selected = download.choose_file(
            [{"name": "a.safetensors"}, {"name": "b.safetensors", "primary": True}], None
        )
        self.assertEqual(selected["name"], "b.safetensors")

    def test_requires_a_name_when_multiple_unmarked_files_exist(self):
        files = [{"name": "a.safetensors"}, {"name": "b.safetensors"}]
        with self.assertRaisesRegex(download.DownloadError, "choose one with --file"):
            download.choose_file(files, None)

    def test_selects_requested_file(self):
        selected = download.choose_file([{"name": "a.safetensors"}, {"name": "b.safetensors"}], "a.safetensors")
        self.assertEqual(selected["name"], "a.safetensors")


class FileSafetyTests(unittest.TestCase):
    def test_rejects_path_traversal_filename(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            with self.assertRaises(download.DownloadError):
                download.safe_destination(Path(temp_dir), "../outside.safetensors")

    def test_reads_case_insensitive_sha256_hash(self):
        value = "A" * 64
        self.assertEqual(download.sha256_from_file({"hashes": {"SHA256": value}}), value.lower())


if __name__ == "__main__":
    unittest.main()
