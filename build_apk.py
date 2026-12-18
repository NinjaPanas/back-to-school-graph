"""Builds the Android app: the same page inside a shell. First it builds the HTML itself.

Needs Java 17 (java, javac and keytool on PATH) and the Android SDK: platforms/android-36 and build-tools 36.0.0
(newer ones work too — the newest available are taken). The script looks for the SDK like this: the ANDROID_HOME variable,
then ANDROID_SDK_ROOT, then the usual places — D:/Android, the Android Studio folder (Windows: %LOCALAPPDATA%/Android/Sdk,
Linux: ~/Android/Sdk, macOS: ~/Library/Android/sdk).
Signing key — android/key.jks, password — android/key.txt. Lose them and a new version will not install over the old one.

Run:  python build_apk.py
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
    sys.exit("Android SDK not found. Say where it is in the ANDROID_HOME variable.")


def newest(folder, wanted):
    """The wanted version, or if it is missing, the newest of those present (by numbers: 36.0.0 is newer than 9.0.0)."""
    if (folder / wanted).is_dir():
        return folder / wanted
    numbers = lambda p: [int(n) if n.isdigit() else 0 for n in p.name.replace("-", ".").split(".")]
    found = sorted((p for p in folder.iterdir() if p.is_dir()), key=numbers)
    if not found:
        sys.exit(f"Nothing in {folder}: install {wanted} with the Android SDK Manager.")
    return found[-1]


SDK = find_sdk()
TOOLS = newest(SDK / "build-tools", "36.0.0")
PLATFORM = newest(SDK / "platforms", "android-36") / "android.jar"
EXE = ".exe" if os.name == "nt" else ""   # aapt2 and zipalign are .exe on Windows, without it on Linux and macOS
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
