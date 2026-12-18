"""Збирає застосунок Android: ту саму сторінку в оболонці. Спершу сам збирає HTML.

Потрібні Java 17 (java, javac і keytool — у PATH) та Android SDK: platforms/android-36 і build-tools 36.0.0
(можна й новіші — візьмуться найновіші, що є). Де лежить SDK, скрипт шукає так: змінна ANDROID_HOME,
потім ANDROID_SDK_ROOT, потім звичні місця — D:/Android, папка Android Studio (Windows: %LOCALAPPDATA%/Android/Sdk,
Linux: ~/Android/Sdk, macOS: ~/Library/Android/sdk).
Ключ підпису — android/key.jks, пароль — android/key.txt. Загубиш їх — нова версія не встановиться поверх старої.

Запуск:  python build_apk.py
"""
import os
import secrets
import shutil
import sys
import subprocess
import zipfile
from pathlib import Path

import build

def find_sdk():
    places = [os.environ.get("ANDROID_HOME"), os.environ.get("ANDROID_SDK_ROOT"), "D:/Android",
              Path(os.environ.get("LOCALAPPDATA", "~")) / "Android" / "Sdk",
              Path.home() / "Android" / "Sdk", Path.home() / "Library" / "Android" / "sdk"]
    for place in places:
        if place and (Path(place).expanduser() / "build-tools").is_dir():
            return Path(place).expanduser()
    sys.exit("Не знайдено Android SDK. Вкажи, де він, у змінній ANDROID_HOME.")


def newest(folder, wanted):
    """Потрібна версія, а якщо її немає — найновіша з тих, що є (за номерами: 36.0.0 новіша за 9.0.0)."""
    if (folder / wanted).is_dir():
        return folder / wanted
    numbers = lambda p: [int(n) if n.isdigit() else 0 for n in p.name.replace("-", ".").split(".")]
    found = sorted((p for p in folder.iterdir() if p.is_dir()), key=numbers)
    if not found:
        sys.exit(f"У {folder} нічого немає: постав {wanted} через Android SDK Manager.")
    return found[-1]


SDK = find_sdk()
TOOLS = newest(SDK / "build-tools", "36.0.0")
PLATFORM = newest(SDK / "platforms", "android-36") / "android.jar"
EXE = ".exe" if os.name == "nt" else ""   # aapt2 і zipalign на Windows — .exe, на Linux і macOS — без нього
ANDROID = build.ROOT / "android"
WORK = ANDROID / "build"
KEY, PASSWORD = ANDROID / "key.jks", ANDROID / "key.txt"


def run(*args):
    subprocess.run([str(a) for a in args], check=True)


def main():
    print(f"Android SDK: {SDK}\nbuild-tools: {TOOLS.name}, platform: {PLATFORM.parent.name}")
    build.build()
    major, minor, fix = map(int, build.VERSION.split("."))
    shutil.rmtree(WORK, ignore_errors=True)
    for folder in ("assets", "gen", "classes"):
        (WORK / folder).mkdir(parents=True)
    shutil.copy(build.ROOT / f"{build.SHORT}.{build.VERSION}.html", WORK / "assets" / "index.html")

    run(TOOLS / f"aapt2{EXE}", "compile", "--dir", ANDROID / "res", "-o", WORK / "res.zip")
    run(TOOLS / f"aapt2{EXE}", "link", "-o", WORK / "base.apk", "-I", PLATFORM, "--manifest", ANDROID / "AndroidManifest.xml",
        "--java", WORK / "gen", "-A", WORK / "assets", "--version-name", build.VERSION,
        "--version-code", major * 10000 + minor * 100 + fix, WORK / "res.zip")
    sources = [*ANDROID.glob("java/**/*.java"), *WORK.glob("gen/**/*.java")]
    run("javac", "-encoding", "UTF-8", "-source", "11", "-target", "11", "-Xlint:-options", "-nowarn",
        "-classpath", PLATFORM, "-d", WORK / "classes", *sources)
    run("java", "-cp", TOOLS / "lib" / "d8.jar", "com.android.tools.r8.D8", "--release", "--min-api", "26",
        "--lib", PLATFORM, "--output", WORK, *WORK.glob("classes/**/*.class"))
    with zipfile.ZipFile(WORK / "base.apk", "a", zipfile.ZIP_DEFLATED) as apk:
        apk.write(WORK / "classes.dex", "classes.dex")
    run(TOOLS / f"zipalign{EXE}", "-f", "4", WORK / "base.apk", WORK / "aligned.apk")

    if not KEY.exists():
        PASSWORD.write_text(secrets.token_hex(16), encoding="ascii")
        run("keytool", "-genkeypair", "-keystore", KEY, "-storepass:file", PASSWORD, "-alias", "b2sg",
            "-keyalg", "RSA", "-keysize", "3072", "-validity", "20000", "-dname", "CN=Back to School Graph")
    out = build.ROOT / f"{build.SHORT}.{build.VERSION}.apk"
    run("java", "-jar", TOOLS / "lib" / "apksigner.jar", "sign", "--ks", KEY, "--ks-pass", f"file:{PASSWORD}",
        "--v4-signing-enabled", "false", "--out", out, WORK / "aligned.apk")
    run("java", "-jar", TOOLS / "lib" / "apksigner.jar", "verify", out)
    shutil.rmtree(WORK)
    print(f"{out}  {out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
