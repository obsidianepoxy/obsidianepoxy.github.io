#!/usr/bin/env python3
"""Writes projects.json — a snapshot of the public repos, so the page renders before
the GitHub API answers (and still renders when it does not).

    python3 snapshot.py
"""
import json
import urllib.request

USER = "obsidianepoxy"
KEEP = ("name", "description", "html_url", "homepage", "language", "topics",
        "stargazers_count", "pushed_at", "has_pages")


def main():
    req = urllib.request.Request(
        f"https://api.github.com/users/{USER}/repos?per_page=100&sort=pushed",
        headers={"Accept": "application/vnd.github+json", "User-Agent": "obsidianepoxy-site"},
    )
    with urllib.request.urlopen(req, timeout=30) as res:
        repos = json.load(res)

    out = []
    for r in repos:
        if r.get("fork"):
            continue
        item = {k: r.get(k) for k in KEEP}
        item["topics"] = item.get("topics") or []
        item["stargazers_count"] = item.get("stargazers_count") or 0
        out.append(item)

    out.sort(key=lambda r: r["name"])
    with open("projects.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"wrote projects.json — {len(out)} repos")


if __name__ == "__main__":
    main()
