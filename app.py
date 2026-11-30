from flask import Flask, render_template, request, jsonify, send_file
from PIL import Image
from cryptography.fernet import Fernet, InvalidToken
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
import base64
import io
import secrets
import struct

app = Flask(__name__)

# Maximum upload size: 12 MB
app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024

MAGIC = b"STGV1"
SALT_LEN = 16
HEADER_LEN = len(MAGIC) + SALT_LEN + 4


# ------------------------------------------
# Encryption key generation
# ------------------------------------------

def key_for(passphrase, salt):
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=600_000
    )

    key = kdf.derive(passphrase.encode("utf-8"))

    return base64.urlsafe_b64encode(key)


# ------------------------------------------
# Image loading
# ------------------------------------------

def load_image(upload):
    if not upload or not upload.filename:
        raise ValueError("Choose an image file first.")

    try:
        im = Image.open(upload.stream)
        im.load()

        return im.convert("RGB")

    except Exception:
        raise ValueError("This file is not a supported image.")


# ------------------------------------------
# Image capacity
# ------------------------------------------

def capacity(im):
    return (im.width * im.height * 3) // 8


# ------------------------------------------
# Embed hidden data using LSB
# ------------------------------------------

def embed(im, payload):
    raw = bytearray(im.tobytes())

    bits = [
        (b >> i) & 1
        for b in payload
        for i in range(7, -1, -1)
    ]

    if len(bits) > len(raw):
        raise ValueError(
            "Image capacity is too small. "
            "Use a larger image or shorter message."
        )

    for i, bit in enumerate(bits):
        raw[i] = (raw[i] & 254) | bit

    return Image.frombytes("RGB", im.size, bytes(raw))


# ------------------------------------------
# Convert image bits back into bytes
# ------------------------------------------

def bits_bytes(raw, count):
    bits = [raw[i] & 1 for i in range(count)]

    out = bytearray()

    for j in range(0, len(bits), 8):
        val = 0

        for bit in bits[j:j + 8]:
            val = (val << 1) | bit

        out.append(val)

    return bytes(out)


# ------------------------------------------
# Extract hidden data
# ------------------------------------------

def extract(im):
    raw = im.tobytes()

    header = bits_bytes(raw, HEADER_LEN * 8)

    if header[:len(MAGIC)] != MAGIC:
        raise ValueError(
            "No StegoVault message signature was found."
        )

    salt = header[len(MAGIC):len(MAGIC) + SALT_LEN]

    length = struct.unpack(">I", header[-4:])[0]

    if (HEADER_LEN + length) * 8 > len(raw):
        raise ValueError(
            "Image payload is invalid or damaged."
        )

    encrypted = bits_bytes(
        raw,
        (HEADER_LEN + length) * 8
    )[HEADER_LEN:]

    return salt, encrypted


# ------------------------------------------
# Main website
# ------------------------------------------

@app.get("/")
def index():
    return render_template("index.html")


# ------------------------------------------
# Health check
# ------------------------------------------

@app.get("/api/health")
def health():
    return jsonify(
        status="online",
        name="StegoVault",
        processing="serverless-compatible",
        crypto="Fernet + PBKDF2"
    )


# ------------------------------------------
# Image inspector
# ------------------------------------------

@app.post("/api/inspect")
def inspect():
    try:
        im = load_image(request.files.get("image"))

        cap = max(
            0,
            capacity(im) - HEADER_LEN - 128
        )

        return jsonify(
            width=im.width,
            height=im.height,
            pixels=im.width * im.height,
            capacity_bytes=cap,
            capacity_kb=round(cap / 1024, 2)
        )

    except ValueError as e:
        return jsonify(error=str(e)), 400


# ------------------------------------------
# Hide and encrypt message
# ------------------------------------------

@app.post("/api/encode")
def encode():
    try:
        im = load_image(request.files.get("image"))

        msg = request.form.get("message", "")
        password = request.form.get("passphrase", "")

        if not msg.strip():
            raise ValueError("Please enter a message.")

        if len(password) < 8:
            raise ValueError(
                "Passphrase must be at least 8 characters."
            )

        salt = secrets.token_bytes(SALT_LEN)

        token = Fernet(
            key_for(password, salt)
        ).encrypt(msg.encode("utf-8"))

        payload = (
            MAGIC
            + salt
            + struct.pack(">I", len(token))
            + token
        )

        encoded = embed(im, payload)

        out = io.BytesIO()

        encoded.save(out, format="PNG")

        out.seek(0)

        return send_file(
            out,
            mimetype="image/png",
            as_attachment=True,
            download_name="stegovault_encoded.png"
        )

    except ValueError as e:
        return jsonify(error=str(e)), 400


# ------------------------------------------
# Reveal and decrypt message
# ------------------------------------------

@app.post("/api/decode")
def decode():
    try:
        im = load_image(request.files.get("image"))

        password = request.form.get("passphrase", "")

        if not password:
            raise ValueError("Enter your passphrase.")

        salt, token = extract(im)

        try:
            message = Fernet(
                key_for(password, salt)
            ).decrypt(token).decode("utf-8")

        except (InvalidToken, UnicodeDecodeError):
            raise ValueError(
                "Wrong passphrase or damaged payload."
            )

        return jsonify(
            message=message,
            recovered=True
        )

    except ValueError as e:
        return jsonify(error=str(e)), 400


# ------------------------------------------
# Upload size error
# ------------------------------------------

@app.errorhandler(413)
def oversized(_):
    return jsonify(
        error="File exceeds 12 MB upload limit."
    ), 413


# ------------------------------------------
# Local development
# ------------------------------------------

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )