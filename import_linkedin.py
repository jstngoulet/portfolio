"""Import a LinkedIn Recommendations Received CSV into the local portfolio."""
import argparse
import csv
import json
import re
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit

TARGET = Path(__file__).parent / "content/reviews.json"


def normalize(value):
    return re.sub(r"[^a-z0-9]", "", value.lower())


def date_label(value):
    for pattern in ("%Y-%m-%d", "%m/%d/%Y", "%d %b %Y", "%b %d, %Y",
                    "%B %d, %Y", "%Y/%m/%d", "%m/%d/%y", "%d %B %Y"):
        try:
            date = datetime.strptime(re.split(r"(?<=\d)[T ]\d\d?:", value)[0], pattern)
            return f"{date:%B} {date.day}, {date.year}"
        except ValueError:
            continue
    raise ValueError(f"Unrecognized date {value!r}")


def read_export(stream):
    reader = csv.reader(stream, strict=True)
    for header in reader:
        fields = [normalize(field) for field in header]
        if "firstname" in fields and "lastname" in fields:
            break
    else:
        raise ValueError("Expected a LinkedIn Recommendations Received CSV")
    for row in reader:
        if not any(row):
            continue
        if len(row) != len(fields):
            raise ValueError(f"Unexpected field count on line {reader.line_num}")
        data = dict(zip(fields, (item.strip() for item in row)))

        def get(*names):
            return next((data[k] for k in names if data.get(k)), "")

        status = get("status", "recommendationstatus")
        if status and status.lower() not in ("visible", "published", "accepted", "displayed"):
            print(f"Skipped line {reader.line_num} with status {status}")
            continue
        name = " ".join([get("firstname"), get("lastname")]).strip()
        text = get("text", "description", "recommendation", "recommendationtext")
        if not name or not text:
            raise ValueError(f"Missing name or recommendation on line {reader.line_num}")
        date = date_label(get("creationdate", "date", "publisheddate", "createddate", "datecreated"))
        url = get("profileurl", "linkedinprofileurl", "url")
        parts = urlsplit(url)
        if parts.scheme != "https" or parts.netloc not in ("www.linkedin.com", "linkedin.com") or not parts.path.startswith("/in/"):
            url = ""
        yield dict(userName=name, userRole=" · ".join(filter(None, [
            get("jobtitle", "title", "position"), get("company", "companyname")])),
            dateGiven=date, userPosition=get("relationship"), profileUrl=url.split("?")[0].split("#")[0],
            text=[p.strip() for p in re.split(r"\r?\n\s*\r?\n", text) if p.strip()])


def merge(existing, incoming):
    def keys(review):
        author = " ".join(review["userName"].casefold().split())
        words = " ".join(" ".join(review["text"]).casefold().split())
        return {(author, "date", review["dateGiven"]), (author, "text", words)}

    seen = set().union(*(keys(r) for r in existing))
    additions = []
    for item in incoming:
        if not seen.isdisjoint(keys(item)):
            continue
        seen.update(keys(item))
        additions.append(item)
    return existing + additions


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("--write", action="store_true", help="Save after reviewing the dry run")
    args = parser.parse_args()
    if "given" in args.csv.name.lower():
        parser.error("Choose Recommendations Received, not Given")
    try:
        existing = json.loads(TARGET.read_text(encoding="utf8"))
        with args.csv.open(encoding="utf-8-sig", newline="") as stream:
            result = merge(existing, read_export(stream))
        for item in result[len(existing):]:
            print(item["dateGiven"], item["userName"], item["text"][0][:80])
        count = len(result) - len(existing)
        print(f"{count} new recommendations")
        if args.write and count:
            temp = TARGET.with_suffix(".json.tmp")
            temp.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
            temp.replace(TARGET)
        elif not args.write:
            print("Dry run. Add --write to save.")
    except (ValueError, OSError, csv.Error) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
