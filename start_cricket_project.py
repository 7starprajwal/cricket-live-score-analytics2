from pathlib import Path

import os
import sys
import json
import time
import socket
import shutil
import subprocess
import webbrowser

from urllib.request import urlopen


ROOT = Path(__file__).resolve().parent

FRONTEND = ROOT / "frontend"

BACKEND = ROOT / "backend"

WEBSITE = "http://localhost:5173/"

ML_URL = "http://127.0.0.1:8000"

API_URL = "http://localhost:5000/api"

NODE = shutil.which("node")

MODELS = {

    "innings_score",

    "batter_score",

    "batter_wicket_risk",

    "bowler_runs",

    "bowler_wicket_risk",

    "player_performance"

}

CHILDREN = []


def heading(title):

    print()

    print("=" * 65)

    print(title)

    print("=" * 65)


def read(url):

    with urlopen(

        url,

        timeout=4

    ) as response:

        return response.read().decode("utf-8")


def ml_healthy(data):

    return (

        data.get("success") is True

        and data.get("service") == "cricket-ml"

        and MODELS.issubset(

            data.get("models_loaded") or []

        )

    )


def check(port):

    try:

        if port == 8000:

            result = json.loads(

                read(ML_URL + "/health")

            )

            return ml_healthy(result)

        if port == 5000:

            result = json.loads(

                read(API_URL + "/health")

            )

            return (

                result.get("success") is True

                and "cricket analytics"

                in result.get(

                    "message", ""

                ).lower()

            )

        if port == 5173:

            html = read(WEBSITE)

            return (

                "/@vite/client" in html

                and "/src/main.jsx" in html

                and "Cricket Analytics" in html

            )

    except Exception:

        return False

    return False


def occupied(port):

    for host in [

        "127.0.0.1",

        "::1"

    ]:

        try:

            with socket.create_connection(

                (host, port),

                timeout=0.5

            ):

                return True

        except OSError:

            continue

    return False


def start_service(

    name,

    port,

    command,

    directory,

    timeout,

    environment

):

    print()

    print("Checking", name)

    print("Port:", port)

    if check(port):

        print("[PASS] Existing service is healthy")

        print("[REUSED]", name)

        return

    if occupied(port):

        print("A service already occupies port", port)

        print("Waiting for existing service health...")

        deadline = time.monotonic() + 20

        while time.monotonic() < deadline:

            if check(port):

                print("[PASS] Existing service ready")

                return

            time.sleep(2)

        raise RuntimeError(

            "Port " +

            str(port) +

            " is occupied but the expected service is not healthy. " +

            "Existing process preserved. Check its terminal."

        )

    print("[STARTING]", name)

    settings = os.environ.copy()

    settings.update(environment)

    process = subprocess.Popen(

        command,

        cwd=directory,

        env=settings,

        creationflags=subprocess.CREATE_NEW_CONSOLE

    )

    CHILDREN.append(process)

    print("Process ID:", process.pid)

    started = time.monotonic()

    last_message = -10

    while time.monotonic() - started < timeout:

        if process.poll() is not None:

            raise RuntimeError(

                name +

                " exited with code " +

                str(process.returncode)

            )

        if check(port):

            elapsed = round(

                time.monotonic() - started,

                1

            )

            print("[PASS]", name, "is ready")

            print("Startup time:", elapsed, "seconds")

            return

        elapsed = int(

            time.monotonic() - started

        )

        if elapsed - last_message >= 10:

            print(

                "Waiting for",

                name,

                "-",

                elapsed,

                "seconds"

            )

            last_message = elapsed

        time.sleep(2)

    raise RuntimeError(

        name +

        " startup timed out. Check its server window."

    )


def main():

    heading("CRICKET ANALYTICS SYSTEM")

    print("Project directory:", ROOT)

    print("Python:", sys.executable)

    if not NODE:

        raise RuntimeError(

            "Node.js is missing from PATH."

        )

    print("Node.js:", NODE)

    required = [

        ROOT / "ml" / "api" / "ml_server.py",

        BACKEND / "src" / "server.js",

        FRONTEND /

        "node_modules" /

        "vite" /

        "bin" /

        "vite.js"

    ]

    heading("STEP 1 - PROJECT FILE VERIFICATION")

    for file in required:

        if not file.is_file():

            raise FileNotFoundError(file)

        print("[FOUND]", file.name)


    heading("STEP 2 - PYTHON MACHINE LEARNING SERVER")

    start_service(

        name="Python ML Server",

        port=8000,

        command=[

            sys.executable,

            "-u",

            str(

                ROOT /

                "ml" /

                "api" /

                "ml_server.py"

            )

        ],

        directory=ROOT,

        timeout=300,

        environment={

            "PORT": "8000",

            "ML_HOST": "127.0.0.1",

            "PYTHONUNBUFFERED": "1"

        }

    )


    heading("STEP 3 - VERIFY SIX TRAINED MODELS")

    health = json.loads(

        read(ML_URL + "/health")

    )

    loaded = set(

        health.get("models_loaded") or []

    )

    for model in sorted(MODELS):

        if model in loaded:

            print("[LOADED]", model)

        else:

            print("[MISSING]", model)

    if not ml_healthy(health):

        raise RuntimeError(

            "All six models are required."

        )

    print()

    print("[PASS] All six models loaded")


    heading("STEP 4 - NODE.JS BACKEND")

    start_service(

        name="Node.js Backend",

        port=5000,

        command=[

            NODE,

            "src/server.js"

        ],

        directory=BACKEND,

        timeout=120,

        environment={

            "PORT": "5000",

            "ML_SERVICE_URL": ML_URL,

            "FRONTEND_URL": WEBSITE.rstrip("/")

        }

    )


    heading("STEP 5 - BACKEND TO ML CONNECTION")

    connection = json.loads(

        read(API_URL + "/ml/health")

    )

    if not ml_healthy(

        connection.get("data", {})

    ):

        raise RuntimeError(

            "The backend cannot verify all six ML models."

        )

    print("[PASS] Backend communicates with Flask")

    print("[PASS] Six models available through Node.js")


    heading("STEP 6 - REACT FRONTEND")

    start_service(

        name="React Frontend",

        port=5173,

        command=[

            NODE,

            "node_modules/vite/bin/vite.js",

            "--host",

            "localhost",

            "--port",

            "5173",

            "--strictPort"

        ],

        directory=FRONTEND,

        timeout=90,

        environment={

            "VITE_API_URL": API_URL

        }

    )


    heading("STEP 7 - FINAL SERVICE VERIFICATION")

    for port in [8000, 5000, 5173]:

        if not check(port):

            raise RuntimeError(

                "Final health check failed on port " +

                str(port)

            )

        print("[PASS] Port", port)

    heading("CRICKET ANALYTICS SYSTEM READY")

    print("Python ML server:", ML_URL)

    print("Backend API:", API_URL)

    print("Website:", WEBSITE)

    print()

    print("All six ML models loaded.")

    print("Backend health verified.")

    print("Frontend server verified.")

    print()

    print("Opening website...")

    opened = webbrowser.open(

        WEBSITE,

        new=2

    )

    if not opened:

        print("Open manually:", WEBSITE)

    print()

    print("Keep the server windows running.")

    print("Use CTRL+C in each server window to stop it.")

    print()

    print("External cricket provider availability")

    print("and AI voice responses require separate testing.")

    print("=" * 65)


if __name__ == "__main__":

    try:

        main()

    except KeyboardInterrupt:

        print("Launcher cancelled.")

        sys.exit(1)

    except Exception as error:

        heading("STARTUP REQUIRES ATTENTION")

        print("Reason:", str(error))

        print()

        print("Existing services have been preserved.")

        print("Check the corresponding server window.")

        sys.exit(1)