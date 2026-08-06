#!/usr/bin/env python3
"""Resolve and download user-authorized Civitai.red model files."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import tempfile
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen

API_ORIGIN = "https://civitai.red"
TOKEN_ENV = "CIVITAI_API_TOKEN"
CHUNK_SIZE = 1024 * 1024
MODEL_PATH = re.compile(r"^/models/(\d+)(?:/[^/]+)?/?$")
VERSION_PATH = re.compile(r"^/api/v1/model-versions/(\d+)/?$")


class DownloadError(RuntimeError):
    """A user-actionable download failure."""


class StripAuthorizationOnRedirect(HTTPRedirectHandler):
    """Permit HTTPS storage redirects while never forwarding the API token."""

    def redirect_request(
        self,
        req: Request,
        fp: Any,
        code: int,
        msg: str,
        headers: Any,
        newurl: str,
    ) -> Request:
        parsed = urlparse(newurl)
        if parsed.scheme != "https" or not parsed.netloc:
            raise DownloadError("Civitai returned a non-HTTPS download redirect; stopped.")
        return Request(newurl, headers={"User-Agent": req.get_header("User-agent") or "civitai-red-download/1.0"})


def parse_input(value: str) -> tuple[str, int]:
    """Return (kind, id), accepting a version id or safe Civitai.red URL."""
    try:
        if value.isdigit():
            return ("version", int(value))

        parsed = urlparse(value)
        if parsed.scheme != "https" or parsed.netloc.lower() not in {"civitai.red", "www.civitai.red"}:
            raise DownloadError("INPUT must be a numeric version ID or an https://civitai.red URL.")

        version_match = VERSION_PATH.fullmatch(parsed.path)
        if version_match:
            return ("version", int(version_match.group(1)))

        model_match = MODEL_PATH.fullmatch(parsed.path)
        if model_match:
            version_ids = parse_qs(parsed.query).get("modelVersionId", [])
            if version_ids:
                if len(version_ids) != 1 or not version_ids[0].isdigit():
                    raise DownloadError("modelVersionId must contain one numeric version ID.")
                return ("version", int(version_ids[0]))
            return ("model", int(model_match.group(1)))
    except (TypeError, ValueError) as error:
        raise DownloadError("INPUT must contain a valid Civitai.red model or version ID.") from error

    raise DownloadError("INPUT must be a Civitai.red model page or model-version API URL.")


def api_get(path: str, token: str | None = None) -> dict[str, Any]:
    request = Request(f"{API_ORIGIN}{path}", headers={"Accept": "application/json", "User-Agent": "civitai-red-download/1.0"})
    if token:
        request.add_header("Authorization", f"Bearer {token}")
    try:
        # nosemgrep: python.lang.security.audit.dynamic-urllib-use-detected.dynamic-urllib-use-detected -- fixed API origin plus validated numeric IDs.
        with urlopen(request, timeout=30) as response:
            payload = json.load(response)
    except HTTPError as error:
        raise DownloadError(http_message(error.code)) from error
    except (URLError, TimeoutError) as error:
        raise DownloadError(f"Could not reach Civitai.red: {error.reason if isinstance(error, URLError) else error}") from error
    if not isinstance(payload, dict):
        raise DownloadError("Civitai returned an unexpected metadata response.")
    return payload


def http_message(code: int) -> str:
    messages = {
        401: "Civitai rejected the token (401). Check CIVITAI_API_TOKEN; do not retry around the gate.",
        403: "Civitai denied this model file (403). Its availability or your authorization does not permit download.",
        404: "Civitai could not find this resource (404). It may be removed or unavailable.",
        429: "Civitai rate-limited this request (429). Wait before trying again.",
    }
    return messages.get(code, f"Civitai request failed with HTTP {code}.")


def resolve_version_id(kind: str, resource_id: int, token: str | None = None) -> tuple[int, bool]:
    if kind == "version":
        return resource_id, False
    model = api_get(f"/api/v1/models/{resource_id}", token)
    versions = model.get("modelVersions")
    if not isinstance(versions, list) or not versions or not isinstance(versions[0], dict):
        raise DownloadError("This model has no downloadable public versions listed by Civitai.")
    version_id = versions[0].get("id")
    if not isinstance(version_id, int):
        raise DownloadError("Civitai returned a model version without a usable ID.")
    return version_id, True


def choose_file(files: Any, requested_name: str | None) -> dict[str, Any]:
    if not isinstance(files, list) or not files:
        raise DownloadError("This version has no files listed by Civitai.")
    valid_files = [item for item in files if isinstance(item, dict) and isinstance(item.get("name"), str)]
    if requested_name:
        matches = [item for item in valid_files if item["name"] == requested_name]
        if len(matches) == 1:
            return matches[0]
        raise DownloadError("Requested --file was not found. Available files:\n" + format_files(valid_files))
    primary = [item for item in valid_files if bool(item.get("primary"))]
    if len(primary) == 1:
        return primary[0]
    if len(valid_files) == 1:
        return valid_files[0]
    raise DownloadError("This version has multiple files; choose one with --file. Available files:\n" + format_files(valid_files))


def format_files(files: list[dict[str, Any]]) -> str:
    return "\n".join(f"  - {item['name']} ({item.get('sizeKB', 'unknown')} KB)" for item in files)


def sha256_from_file(file_info: dict[str, Any]) -> str | None:
    hashes = file_info.get("hashes")
    if not isinstance(hashes, dict):
        return None
    value = hashes.get("SHA256") or hashes.get("sha256")
    return value.lower() if isinstance(value, str) and re.fullmatch(r"[0-9a-fA-F]{64}", value) else None


def safe_destination(output_dir: Path, filename: str) -> Path:
    if Path(filename).name != filename or filename in {"", ".", ".."}:
        raise DownloadError("Civitai returned an unsafe filename; stopped.")
    output_dir.mkdir(parents=True, exist_ok=True)
    return output_dir / filename


def hash_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(CHUNK_SIZE), b""):
            digest.update(chunk)
    return digest.hexdigest()


def download(download_url: str, destination: Path, token: str, expected_hash: str | None) -> None:
    parsed = urlparse(download_url)
    if parsed.scheme != "https" or parsed.netloc.lower() not in {"civitai.red", "www.civitai.red"}:
        raise DownloadError("Civitai returned an unexpected download endpoint; stopped.")
    if destination.exists():
        if expected_hash and hash_file(destination) == expected_hash:
            print(f"Already downloaded and SHA-256 verified: {destination}")
            return
        raise DownloadError(f"Destination exists and will not be overwritten: {destination}")

    request = Request(download_url, headers={"Authorization": f"Bearer {token}", "User-Agent": "civitai-red-download/1.0"})
    opener = build_opener(StripAuthorizationOnRedirect())
    temp_path: Path | None = None
    try:
        with opener.open(request, timeout=60) as response:
            with tempfile.NamedTemporaryFile(mode="wb", dir=destination.parent, prefix=f".{destination.name}.", suffix=".part", delete=False) as temporary:
                temp_path = Path(temporary.name)
                while chunk := response.read(CHUNK_SIZE):
                    temporary.write(chunk)
        actual_hash = hash_file(temp_path)
        if expected_hash and actual_hash != expected_hash:
            raise DownloadError("Downloaded file SHA-256 did not match Civitai metadata; the partial file was removed.")
        temp_path.replace(destination)
        print(f"Downloaded: {destination}")
        print(f"SHA-256: {actual_hash}" + (" (verified)" if expected_hash else " (no Civitai SHA-256 supplied)"))
    except HTTPError as error:
        raise DownloadError(http_message(error.code)) from error
    except (URLError, TimeoutError) as error:
        raise DownloadError(f"Download did not complete: {error.reason if isinstance(error, URLError) else error}") from error
    finally:
        if temp_path and temp_path.exists():
            temp_path.unlink()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", metavar="INPUT", help="Civitai.red model URL, version API URL, or numeric version ID")
    parser.add_argument("--file", help="Exact file name when the version contains multiple files")
    parser.add_argument("--output-dir", type=Path, default=Path.home() / "Downloads" / "civitai-red")
    parser.add_argument("--dry-run", action="store_true", help="Resolve file metadata without downloading")
    args = parser.parse_args()

    try:
        token = None if args.dry_run else os.environ.get(TOKEN_ENV)
        if not args.dry_run and not token:
            raise DownloadError(f"Set {TOKEN_ENV} in your shell before downloading. Never paste it into chat or a URL.")
        kind, resource_id = parse_input(args.input)
        version_id, used_default_version = resolve_version_id(kind, resource_id, token)
        version = api_get(f"/api/v1/model-versions/{version_id}", token)
        selected = choose_file(version.get("files"), args.file)
        filename = selected["name"]
        print(f"Version: {version_id}" + (" (first version listed by Civitai)" if used_default_version else ""))
        print(f"File: {filename}")
        print(f"Size: {selected.get('sizeKB', 'unknown')} KB")
        print(f"Scan: {selected.get('virusScanResult', 'unknown')}")
        expected_hash = sha256_from_file(selected)
        if expected_hash:
            print(f"Expected SHA-256: {expected_hash}")
        if args.dry_run:
            return 0

        assert token is not None
        download_url = selected.get("downloadUrl")
        if not isinstance(download_url, str):
            raise DownloadError("Civitai did not provide a download URL for this file.")
        download(download_url, safe_destination(args.output_dir, filename), token, expected_hash)
        return 0
    except DownloadError as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
