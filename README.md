# StegoVault — Secure Image Steganography
A local Flask web application that encrypts a text message using Fernet and hides the encrypted payload in RGB image pixels using least-significant-bit (LSB) steganography.

## Run on Windows
```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```
Visit http://127.0.0.1:5000

If PowerShell activation is blocked:
```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

## API
- GET `/api/health`
- POST `/api/inspect` — multipart `image`
- POST `/api/encode` — multipart `image`, `message`, `passphrase`; returns PNG
- POST `/api/decode` — multipart `image`, `passphrase`; returns JSON

## Notes
Use PNG for encoded images. JPEG recompression, resizing, filters or edits can destroy LSB payload. Educational project only, not an audited security tool.
