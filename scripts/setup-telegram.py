"""Set up a dedicated CASE TRACE test bot from a private terminal."""

import getpass
import json
import os
from pathlib import Path
import re
import secrets
import sys
import urllib.request


def main():
    if not sys.stdin.isatty() or not sys.stderr.isatty():
        sys.exit("Run this in a private terminal.")
    target = Path.home() / ".case-trace" / "telegram.env"
    if target.exists():
        sys.exit(f"{target} already exists. Move it before setting up a different bot.")
    token = getpass.getpass("BotFather token (hidden): ").strip()
    if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", token):
        sys.exit("Check the token format in BotFather.")

    marker = "CASE TRACE " + secrets.token_hex(5)
    print(f"From your own Telegram account, open the new bot, press Start and send: {marker}")
    input("Press Enter after sending the message. ")
    url = f"https://api.telegram.org/bot{token}/getUpdates"
    try:
        with urllib.request.urlopen(url, timeout=15) as response:
            updates = json.load(response)["result"]
    except (OSError, ValueError, KeyError):
        sys.exit("Could not read updates. Check the token, network and any other bot poller or webhook.")

    for update in updates:
        message = update.get("message", {})
        sender = message.get("from", {})
        chat = message.get("chat", {})
        if (message.get("text") == marker and chat.get("type") == "private"
                and sender.get("id") == chat.get("id") and not sender.get("is_bot")):
            break
    else:
        sys.exit("No matching private test message found. Run again with the new code.")

    target.parent.mkdir(mode=0o700, exist_ok=True)
    with os.fdopen(os.open(target, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as config:
        config.write(f"CASE_TRACE_TELEGRAM_TOKEN={token}\n")
        config.write(f"CASE_TRACE_TELEGRAM_USER={sender['id']}\n")
    print(f"Saved the bot and tester configuration to {target}")


if __name__ == "__main__":
    main()
