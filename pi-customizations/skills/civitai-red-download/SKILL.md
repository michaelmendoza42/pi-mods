---
name: civitai-red-download
description: Download an authorized Civitai.red model file from a pasted model or version URL using the user's official CIVITAI_API_TOKEN. Use when a user wants a repeatable local Civitai.red download; it never automates login, stores credentials, or bypasses availability controls.
compatibility: Python 3 standard library; a user-authorized Civitai API token in CIVITAI_API_TOKEN.
---

# Civitai.red Download

Download a model file the user is authorized to access from a pasted
`https://civitai.red/models/...` link. The bundled script uses documented
Civitai API endpoints and an official token supplied only through the process
environment.

## Safety boundary

- Require `CIVITAI_API_TOKEN`; never ask the user to paste it into chat, put it
  in a URL, save it to disk, or print it.
- Accept only `https://civitai.red` model pages, model-version endpoints, or a
  numeric model-version ID. Do not fetch HTML, automate login, reuse browser
  cookies, or probe alternate hosts.
- Download only after resolving Civitai's API metadata. Respect Civitai's
  authorization, availability, licenses, and rate limits. A `401`, `403`,
  `404`, or `429` is a stop condition, not a reason to retry around a gate.
- The Civitai download endpoint may redirect an authorized request to a
  short-lived HTTPS storage URL. The script follows that redirect without
  forwarding the API token.

## Use

1. Ask the user to set their official Civitai token locally, outside chat:

   ```bash
   export CIVITAI_API_TOKEN='...'
   ```

2. Run the downloader with the model link they pasted. The default target is
   `~/Downloads/civitai-red`; use `--output-dir` to choose another directory.

   ```bash
   python3 scripts/download.py \
     'https://civitai.red/models/140272/hassaku-xl-illustrious?modelVersionId=1240288'
   ```

3. If a version has multiple files and no primary file, rerun with the exact
   filename from the printed choices:

   ```bash
   python3 scripts/download.py '<model-url>' --file 'model.safetensors'
   ```

4. Report the final local path and SHA-256 verification result. Do not expose
   the token in the report.

## Script interface

```bash
python3 scripts/download.py INPUT [--file NAME] [--output-dir DIR] [--dry-run]
```

- `INPUT` is a Civitai.red model page URL, a Civitai.red model-version API URL,
  or a numeric model-version ID.
- `--dry-run` resolves and prints the selected file metadata without requiring
  a token or downloading it.
- If a model page lacks `modelVersionId`, the script resolves its first API
  listed version and prints that choice before continuing.
- Existing matching files are retained when their SHA-256 matches the Civitai
  metadata; otherwise the script refuses to overwrite them.

## Verification

```bash
python3 -m unittest discover -s tests -p 'test_*.py' -v
python3 scripts/download.py --help
```
