# StegoVault — Secure Image Steganography

StegoVault is a web-based image steganography application that allows users to hide confidential messages inside digital images and recover them when needed. It combines image processing, cryptographic encryption, and a simple web interface to demonstrate secure data communication.

The project is developed as a B.Tech Computer Science Engineering project.

## Features

- Hide secret messages inside images using Least Significant Bit (LSB) steganography.
- Encrypt messages before embedding them into images.
- Recover hidden messages using the correct passphrase.
- Image upload with preview.
- Image information and storage capacity analysis.
- Password-based encryption using Fernet.
- Key derivation using PBKDF2-HMAC-SHA256.
- Responsive user interface.
- REST API for image encoding, decoding, and inspection.
- Download processed images in PNG format.

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Flask | Web application framework |
| HTML5 | Page structure |
| CSS3 | Interface styling |
| JavaScript | Client-side interaction |
| Pillow | Image processing |
| Cryptography | Encryption and key derivation |
| LSB Steganography | Hiding data inside image pixels |
| Git & GitHub | Version control |
| Vercel | Cloud deployment |

## Project Structure

```text
StegoVault/
│
├── app.py
├── requirements.txt
├── README.md
├── .gitignore
├── .python-version
│
├── templates/
│   └── index.html
│
├── static/
│   ├── style.css
│   └── app.js
│
└── public/
