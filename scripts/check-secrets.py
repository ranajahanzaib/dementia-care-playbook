"""Check repository files for common credential formats without printing values."""

import argparse
import re
import subprocess
import sys
from pathlib import Path

PATTERNS = {
    "private key": rb"-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----",
    "AWS access key": rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    "GitHub token": rb"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b",
    "API key": rb"\b(?:sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}|AIza[A-Za-z0-9_-]{35})\b",
    "Slack token": rb"\bxox[baprs]-[A-Za-z0-9-]{20,}\b",
    "Stripe secret": rb"\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b",
    "JWT": rb"\beyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\b",
    "remote database credentials": rb"postgres(?:ql)?://[^\s/:]+:[^\s@]+@(?!(?:localhost|127\.0\.0\.1)(?=[:/]))[^\s/]+",
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--working-tree", action="store_true", help="Include untracked, non-ignored files")
    args = parser.parse_args()
    command = ["git", "ls-files", "-z", "--cached"]
    if args.working_tree:
        command.extend(["--others", "--exclude-standard"])
    files = subprocess.check_output(command).split(b"\0")
    found = False
    for raw in files:
        if not raw:
            continue
        path = Path(raw.decode())
        if path.is_symlink() or not path.is_file():
            continue
        for number, line in enumerate(path.read_bytes().splitlines(), 1):
            for label, pattern in PATTERNS.items():
                if re.search(pattern, line):
                    print(f"{path}:{number}: possible {label}")
                    found = True
    if found:
        return 1
    print("No matching credentials found.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
