
const $ = (id) => document.getElementById(id);

const names = {
    home: "Overview",
    encode: "Hide a message",
    decode: "Reveal a message",
    inspect: "Image inspector",
    about: "Security & technology"
};

// -----------------------------
// Navigation
// -----------------------------

function page(name) {
    document.querySelectorAll(".page").forEach((p) => {
        p.classList.toggle("active", p.id === name);
    });

    document.querySelectorAll(".nav").forEach((n) => {
        n.classList.toggle("active", n.dataset.page === name);
    });

    const crumb = $("crumb");
    if (crumb) crumb.textContent = names[name] || "StegoVault";

    $("sidebar")?.classList.remove("open");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

document.querySelectorAll("[data-page]").forEach((element) => {
    element.addEventListener("click", () => {
        page(element.dataset.page);
    });
});

// Mobile menu
const menu = $("menu");

if (menu) {
    menu.onclick = () => {
        document.querySelector(".sidebar")?.classList.toggle("open");
    };
}

// -----------------------------
// Backend health
// -----------------------------

fetch("/api/health")
    .then((response) => response.json())
    .then((data) => {
        const engine = $("engine");

        if (engine) {
            engine.textContent =
                data.status === "online"
                    ? "Engine online"
                    : "Engine offline";
        }
    })
    .catch(() => {
        const engine = $("engine");

        if (engine) {
            engine.textContent = "Engine offline";
        }
    });

// -----------------------------
// Error messages
// -----------------------------

function error(id, message) {
    const element = $(id);

    if (!element) {
        console.error("Missing HTML element:", id);
        return;
    }

    element.textContent = message;
    element.classList.toggle("hidden", !message);
}

// -----------------------------
// File size formatting
// -----------------------------

function bytes(n) {
    if (n < 1024) {
        return `${n} B`;
    }

    if (n < 1048576) {
        return `${(n / 1024).toFixed(1)} KB`;
    }

    return `${(n / 1048576).toFixed(2)} MB`;
}

// -----------------------------
// Image picker
// -----------------------------

function picker(prefix, callback) {
    const input = $(prefix + "image");
    const drop = $(prefix + "drop");
    const preview = $(prefix + "preview");
    const img = $(prefix + "img");
    const name = $(prefix + "name");
    const meta = $(prefix + "meta");
    const remove = $(prefix + "remove");

    let file = null;

    const errorId =
        prefix === "e"
            ? "eerror"
            : prefix === "d"
                ? "derror"
                : "ierror";

    function set(f) {
        if (!f) return;

        if (f.size > 12 * 1024 * 1024) {
            callback(null);

            error(
                errorId,
                "Image exceeds the 12 MB limit."
            );

            return;
        }

        file = f;
        callback(f);

        if (img) {
            img.src = URL.createObjectURL(f);
        }

        if (name) {
            name.textContent = f.name;
        }

        if (meta) {
            meta.textContent = bytes(f.size);
        }

        preview?.classList.remove("hidden");

        drop?.querySelectorAll(
            ":scope > b, :scope > strong, :scope > small"
        ).forEach((element) => {
            element.classList.add("hidden");
        });

        error(errorId, "");
    }

    if (input) {
        input.onchange = () => {
            set(input.files[0]);
        };
    }

    if (drop) {
        ["dragover", "dragenter"].forEach((eventName) => {
            drop.addEventListener(eventName, (event) => {
                event.preventDefault();
                drop.classList.add("drag");
            });
        });

        ["dragleave", "drop"].forEach((eventName) => {
            drop.addEventListener(eventName, (event) => {
                event.preventDefault();
                drop.classList.remove("drag");
            });
        });

        drop.addEventListener("drop", (event) => {
            set(event.dataTransfer.files[0]);
        });
    }

    if (remove) {
        remove.onclick = (event) => {
            event.preventDefault();
            event.stopPropagation();

            file = null;

            if (input) {
                input.value = "";
            }

            callback(null);

            preview?.classList.add("hidden");

            drop?.querySelectorAll(
                ":scope > b, :scope > strong, :scope > small"
            ).forEach((element) => {
                element.classList.remove("hidden");
            });

            error(errorId, "");
        };
    }

    return () => file;
}

// -----------------------------
// Selected images
// -----------------------------

let enc = null;
let dec = null;
let ins = null;

// Encoding image picker
const getEnc = picker("e", (file) => {
    enc = file;

    if (!file) return;

    const image = new Image();

    image.onload = () => {
        const estimatedCapacity = Math.max(
            0,
            image.width * image.height * 3 / 8 - 160
        );

        const capacity = $("capacity");
        const meter = $("meter");
        const meterLabel = $("meterlabel");

        if (capacity) {
            capacity.textContent = bytes(estimatedCapacity);
        }

        if (meter) {
            meter.style.width =
                Math.min(100, estimatedCapacity / 1048576 * 100) + "%";
        }

        if (meterLabel) {
            meterLabel.textContent =
                `${image.width} × ${image.height} · ${bytes(estimatedCapacity)} estimated`;
        }
    };

    image.src = URL.createObjectURL(file);
});

// Decoding image picker
const getDec = picker("d", (file) => {
    dec = file;
});

// Inspector image picker
const getIns = picker("i", (file) => {
    ins = file;

    if (file) {
        inspect(file);
    }
});

// -----------------------------
// Message character counter
// -----------------------------

const message = $("message");

if (message) {
    message.oninput = () => {
        const count = $("count");

        if (count) {
            count.textContent =
                `${message.value.length} characters`;
        }
    };
}

// -----------------------------
// Password strength meter
// -----------------------------

const epass = $("epass");

if (epass) {
    epass.oninput = () => {
        const password = epass.value;

        let score = 0;

        if (password.length >= 8) score++;
        if (password.length >= 12) score++;

        if (
            /[a-z]/.test(password) &&
            /[A-Z]/.test(password)
        ) {
            score++;
        }

        if (
            /[0-9]/.test(password) &&
            /[^a-zA-Z0-9]/.test(password)
        ) {
            score++;
        }

        const bar = $("bar");
        const strengthText = $("strengthtext");

        if (bar) {
            bar.style.width = score * 25 + "%";
            bar.style.background =
                score > 2 ? "#1ca078" : "#e3a34a";
        }

        if (strengthText) {
            strengthText.textContent = [
                "Use a longer mixed passphrase.",
                "Weak",
                "Fair",
                "Good",
                "Strong"
            ][score];
        }
    };
}

// -----------------------------
// Show / hide password
// -----------------------------

document.querySelectorAll("[data-show]").forEach((button) => {
    button.onclick = () => {
        const input = $(button.dataset.show);

        if (!input) return;

        input.type =
            input.type === "password"
                ? "text"
                : "password";

        button.textContent =
            input.type === "password"
                ? "Show"
                : "Hide";
    };
});

// -----------------------------
// ENCRYPT & EMBED
// -----------------------------

const encodeButton = $("encodeBtn");

if (encodeButton) {
    encodeButton.onclick = async () => {
        error("eerror", "");

        $("eresult")?.classList.add("hidden");

        if (!enc) {
            error("eerror", "Select a cover image.");
            return;
        }

        if (!$("message")?.value.trim()) {
            error("eerror", "Enter your secret message.");
            return;
        }

        if (($("epass")?.value.length || 0) < 8) {
            error(
                "eerror",
                "Passphrase must be at least 8 characters."
            );
            return;
        }

        encodeButton.disabled = true;
        encodeButton.textContent = "Encrypting...";

        const formData = new FormData();

        formData.append("image", enc);
        formData.append("message", $("message").value);
        formData.append("passphrase", $("epass").value);

        try {
            const response = await fetch("/api/encode", {
                method: "POST",
                body: formData
            });

            if (!response.ok) {
                const data = await response.json();

                throw new Error(
                    data.error || "Encryption failed."
                );
            }

            const blob = await response.blob();

            const download = $("download");

            if (download) {
                download.href = URL.createObjectURL(blob);
            }

            $("eresult")?.classList.remove("hidden");

            activity(
                "Encoded image",
                "Encrypted PNG ready"
            );

        } catch (err) {
            error("eerror", err.message);

        } finally {
            encodeButton.disabled = false;

            encodeButton.textContent =
                "Encrypt & embed message →";
        }
    };
}

// -----------------------------
// DECRYPT & REVEAL
// -----------------------------

const decodeButton = $("decodeBtn");

if (decodeButton) {
    decodeButton.onclick = async () => {
        error("derror", "");

        $("dresult")?.classList.add("hidden");

        if (!dec) {
            error("derror", "Choose an encoded image.");
            return;
        }

        if (!$("dpass")?.value) {
            error("derror", "Enter your passphrase.");
            return;
        }

        decodeButton.disabled = true;
        decodeButton.textContent = "Decrypting...";

        const formData = new FormData();

        formData.append("image", dec);
        formData.append("passphrase", $("dpass").value);

        try {
            const response = await fetch("/api/decode", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Decryption failed."
                );
            }

            const recovered = $("recovered");

            if (recovered) {
                recovered.value = data.message;
            }

            $("dresult")?.classList.remove("hidden");

            activity(
                "Decoded message",
                "Recovery successful"
            );

        } catch (err) {
            error("derror", err.message);

        } finally {
            decodeButton.disabled = false;

            decodeButton.textContent =
                "Decrypt & reveal message →";
        }
    };
}

// -----------------------------
// Copy recovered message
// -----------------------------

const copyButton = $("copy");

if (copyButton) {
    copyButton.onclick = async () => {
        const recovered = $("recovered");
        const status = $("copystatus");

        if (!recovered) return;

        try {
            await navigator.clipboard.writeText(
                recovered.value
            );

        } catch {
            recovered.select();
            document.execCommand("copy");
        }

        if (status) {
            status.textContent = "Copied!";
        }
    };
}

// -----------------------------
// Image inspector
// -----------------------------

async function inspect(file) {
    error("ierror", "");

    const formData = new FormData();

    formData.append("image", file);

    try {
        const response = await fetch("/api/inspect", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Image inspection failed."
            );
        }

        const dims = $("dims");
        const pixels = $("pixels");
        const capacity = $("icap");

        if (dims) {
            dims.textContent =
                `${data.width} × ${data.height}`;
        }

        if (pixels) {
            pixels.textContent =
                data.pixels.toLocaleString();
        }

        if (capacity) {
            capacity.textContent =
                bytes(data.capacity_bytes);
        }

    } catch (err) {
        error("ierror", err.message);
    }
}

// -----------------------------
// Activity history
// -----------------------------

function activity(title, detail) {
    const list = $("activity");

    if (!list) return;

    list.classList.remove("empty");

    const row = document.createElement("p");

    row.className = "activityrow";
    row.textContent = `${title} — ${detail}`;

    list.prepend(row);
}

// Clear activity
const clearButton = $("clear");

if (clearButton) {
    clearButton.onclick = () => {
        const list = $("activity");

        if (!list) return;

        list.innerHTML =
            '<span>◈</span><b>No activity yet</b>' +
            '<p>Completed actions appear here in this session.</p>';

        list.className = "empty";
    };
}
