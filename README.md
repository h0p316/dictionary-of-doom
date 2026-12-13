<div align="center">

```
██████╗ ██╗ ██████╗████████╗██╗ ██████╗ ███╗   ██╗ █████╗ ██████╗ ██╗   ██╗
██╔══██╗██║██╔════╝╚══██╔══╝██║██╔═══██╗████╗  ██║██╔══██╗██╔══██╗╚██╗ ██╔╝
██║  ██║██║██║        ██║   ██║██║   ██║██╔██╗ ██║███████║██████╔╝ ╚████╔╝
██║  ██║██║██║        ██║   ██║██║   ██║██║╚██╗██║██╔══██║██╔══██╗  ╚██╔╝
██████╔╝██║╚██████╗   ██║   ██║╚██████╔╝██║ ╚████║██║  ██║██║  ██║   ██║
╚═════╝ ╚═╝ ╚═════╝   ╚═╝   ╚═╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝
                        ⚡ OF DOOM ⚡
```

**5 million ways to say _"I told you to use a passphrase."_**

![no backend](https://img.shields.io/badge/backend-none%2C%20we're%20cowboys-33ff66)
![dependencies](https://img.shields.io/badge/dependencies-zero-brightgreen)
![doom level](https://img.shields.io/badge/doom-maximum-red)
![privacy](https://img.shields.io/badge/data%20leaves%20browser-never-blue)

</div>

A 100% **local** wordlist generator for **John the Ripper** & **Hashcat**.
No backend. No build step. No dependencies. No data leaving your machine.
The only thing being transmitted is your disappointment in `Summer2023!`.

## 🚀 Run it

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

That's it. That's the DevOps pipeline.
(Yes, you *need* the server — browsers refuse to spawn Workers from `file://`. We don't make the rules.)

## ⚔️ Features

| Feature | What it does |
|---|---|
| 🧬 **Permutations** | Combines distinct base words — zero `alice_alice` crimes committed |
| 🎯 **Pattern mode** | `$$(word1)123(word2)55` → `$$alice123bob55`. You're the architect now |
| 🎭 **Mask attack** | Hashcat-style `?l?l?l?l?d?d` — brute-force shapes, no words needed |
| 🔪 **Mutations** | UPPERCASE, l33t (basic/full), reverse, digits, years, prefix/suffix |
| 📅 **Date appends** | `ddmm`, `mmdd`, `ddmmyy`, `ddmmyyyy`… birthdays never stood a chance |
| 💀 **Special chars** | Tick `!@#$%&*?` or paste your own cursed runes (`^~|->`) |
| 🧹 **Quality filter** | Banishes `000000` and `123456` to the shadow realm (optional) |
| 🧵 **Multi-threaded** | 1–16 Web Workers splitting the doom across your CPU cores |
| 🔮 **Live estimate** | Count + file size + time *before* you commit to the bit |
| 👀 **Peek** | Preview the first 12 candidates. Taste before you bake |
| ⏸️ **Pause/Resume/Abort** | Full nuclear command authority over the workers |
| 💾 **Export** | `.txt` (JtR-ready) or `.csv` — download or pick the folder yourself |
| 🧠 **Memory** | Remembers your inputs via `localStorage`, like a loyal familiar |

## 🔓 Feed the beast

```bash
john --wordlist=wordlist.txt hashes.txt
hashcat -m 0 -a 0 hashes.txt wordlist.txt
```

## 📁 Files

```
index.html   ← UI + logic (one file, inline, zero shame)
worker.js    ← the engine, sweating in a Web Worker
```

---

<div align="center">

*⚠️ For authorized security audits only. With great doom comes great responsibility.*

**Crafted by [Amod Kumar](https://github.com/amodkumar)** ☠️

**Star ⭐ this repo or the dictionary gets longer.**

</div>
