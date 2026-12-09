"""Registrators support: URL templating and HTTP directory browsing."""

from typing import List, Dict
import re
import urllib.request
import urllib.parse


ALLOWED_PLACEHOLDERS = frozenset({"date", "user", "time", "type", "file"})
PLACEHOLDER_LABELS = {
    "date": "Дата",
    "user": "Пользователь",
    "time": "Время",
    "type": "Тип",
    "file": "Файл",
}
TEMPLATE_MARKERS = ["<date>", "<user>", "<time>", "<type>", "<file>"]


def normalize_template(url_template: str) -> str:
    """Normalize {name} markers to <name> form."""
    t = str(url_template or "")
    for name in ALLOWED_PLACEHOLDERS:
        t = t.replace("{" + name + "}", "<" + name + ">")
    return t


def extract_placeholders(url_template: str) -> List[str]:
    """Return placeholder names in template order (unique, first occurrence wins)."""
    t = normalize_template(url_template)
    names: List[str] = []
    for m in re.finditer(r"<([^<>\s]+)>", t):
        name = (m.group(1) or "").strip().lower()
        if name in ALLOWED_PLACEHOLDERS and name not in names:
            names.append(name)
    return names


def path_placeholders(url_template: str) -> List[str]:
    """Path segments for browsing (all placeholders except file)."""
    return [p for p in extract_placeholders(url_template) if p != "file"]


def placeholder_schema(url_template: str) -> Dict:
    """Metadata for UI: path placeholder order and Russian labels."""
    path_ph = path_placeholders(url_template)
    return {
        "path_placeholders": path_ph,
        "placeholder_labels": [
            {"name": p, "label": PLACEHOLDER_LABELS.get(p, p)} for p in path_ph
        ],
    }


def parse_parent_path(parent: str, path_ph: List[str]) -> Dict[str, str]:
    """Map slash-separated parent values to placeholder names (template order)."""
    parts: Dict[str, str] = {}
    if not parent or not path_ph:
        return parts
    vals = [v for v in str(parent).split("/") if v != ""]
    for i, key in enumerate(path_ph):
        if i < len(vals):
            parts[key] = vals[i]
    return parts


class Registrator:
    def __init__(self, name: str, url_template: str, local_folder: str = "",
                 enabled: bool = True, rid: int | None = None):
        self.id = rid
        self.name = name
        self.url_template = normalize_template(url_template)
        self.enabled = bool(enabled)
        self.local_folder = local_folder or ""

    def placeholders(self) -> List[str]:
        return extract_placeholders(self.url_template)

    def path_placeholders(self) -> List[str]:
        return path_placeholders(self.url_template)

    def base_url(self) -> str:
        return self.build_partial_url({})

    def build_url(self, date: str = "", user: str = "", time_s: str = "",
                  type_s: str = "", file_s: str = "") -> str:
        return self.build_url_from_parts({
            "date": date,
            "user": user,
            "time": time_s,
            "type": type_s,
            "file": file_s,
        })

    def build_url_from_parts(self, parts: Dict[str, str]) -> str:
        url = str(self.url_template or "")
        for key, val in (parts or {}).items():
            if val is None or val == "":
                continue
            token = "<" + str(key).strip().lower() + ">"
            if token in url:
                url = url.replace(token, urllib.parse.quote(str(val)))
        return url

    def build_partial_url(self, parts: Dict[str, str] | None = None) -> str:
        """Fill given parts, then truncate before the next unfilled placeholder."""
        parts = parts or {}
        url = str(self.url_template or "")

        for key, val in parts.items():
            if val is None or val == "":
                continue
            token = "<" + str(key).strip().lower() + ">"
            if token in url:
                url = url.replace(token, urllib.parse.quote(str(val)))

        match = re.search(r"<[^>]+>", url)
        if match:
            url = url[:match.start()]

        url = re.sub(r"/+$", "", url)
        url = re.sub(r"/+", "/", url)
        url = re.sub(r"^http:/", "http://", url)
        url = re.sub(r"^https:/", "https://", url)
        return url

    def browse_url(self, level: str, parts: Dict[str, str]) -> str:
        """Build listing URL for a browse level (path placeholder name or 'file')."""
        path_ph = self.path_placeholders()
        level = str(level or "").strip().lower()

        if level == "file":
            filled = {k: parts[k] for k in path_ph if parts.get(k)}
            if len(filled) < len(path_ph):
                raise ValueError("not all path placeholders filled for file listing")
            return self.build_partial_url(filled)

        if level not in path_ph:
            raise ValueError(f"unknown browse level: {level}")

        idx = path_ph.index(level)
        filled = {path_ph[i]: parts[path_ph[i]] for i in range(idx) if parts.get(path_ph[i])}
        return self.build_partial_url(filled)


def parse_directory_listing(url: str) -> List[str]:
    """Fetch an HTTP directory listing and return entry names."""
    try:
        with urllib.request.urlopen(url, timeout=8) as resp:
            html = resp.read().decode("utf-8", "ignore")
    except Exception:
        return []
    names: List[str] = []
    for m in re.finditer(r"<a\s+href=\"([^\"]+)\"", html, flags=re.IGNORECASE):
        href = m.group(1)
        if href in ("../", "./"):
            continue
        name = href.rstrip("/")
        if not name or name.startswith("?"):
            continue
        try:
            name = urllib.parse.unquote(name)
        except Exception:
            pass
        names.append(name)
    return sorted({n for n in names})
