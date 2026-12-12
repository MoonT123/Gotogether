"""Xuất danh sách quán của một phiên bản cho backend (spec 004 FR-18, plan D-A8). Khung: chưa cài đặt."""
from pathlib import Path


def area_from_address(address: str) -> str:
    raise NotImplementedError


def hours_line(open_hours: str) -> str | None:
    raise NotImplementedError


def export_places(version_dir: Path, snapshot_dir: Path) -> list[dict]:
    raise NotImplementedError


def write_export(records: list[dict], out: Path) -> None:
    raise NotImplementedError


def main(argv=None) -> int:
    raise NotImplementedError
