"""Acceptance test for spec 004: AC-13 (committed OpenAPI file = code; paths under /v1).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
import json

from api_support import CONTRACT_FILE
from app.export_openapi import openapi_json
from app.main import create_app


def test_ac13_committed_contract_equals_the_generated_one():
    generated = openapi_json(create_app())

    assert CONTRACT_FILE.is_file(), "run: python -m app.export_openapi"
    assert CONTRACT_FILE.read_text(encoding="utf-8") == generated


def test_ac13_every_path_is_versioned_except_health():
    paths = json.loads(openapi_json(create_app()))["paths"]

    assert "/health" in paths
    assert {"/v1/model", "/v1/recommendations", "/v1/places/{place_key}/similar",
            "/v1/places/{place_key}", "/v1/vocabulary"} <= set(paths)
    assert all(p.startswith("/v1/") for p in paths if p != "/health")
