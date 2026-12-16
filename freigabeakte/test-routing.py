"""Tests the loopback Node-RED flow. No requests to external endpoints."""
import json
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ENDPOINT = "http://127.0.0.1:18897/freigabe/pruefpfad"
CASES = [
    ("Standard", dict(cost=1600, external=False, data=False), 200, ["fach"]),
    ("Sicherheit + Datenschutz", dict(cost=3200, external=True, data=True), 200, ["fach", "sec", "privacy"]),
    ("Unter dem Grenzwert", dict(cost=9999, external=False, data=False), 200, ["fach"]),
    ("Genau am Grenzwert", dict(cost=10000, external=False, data=False), 200, ["fach", "budget"]),
    ("Alle Prüfstationen", dict(cost=14750, external=True, data=True), 200, ["fach", "sec", "privacy", "budget"]),
    ("Datenschutz + Budget ohne externen Dienst", dict(cost=14750, external=False, data=True), 200, ["fach", "privacy", "budget"]),
    ("Numerischer String", dict(cost="10000", external=False, data=False), 422, None),
    ("Negativer Betrag", dict(cost=-1, external=False, data=False), 422, None),
    ("Pflichtfeld fehlt", dict(cost=555, data=False), 422, None),
]
for name, data, expected, route in CASES:
    request = Request(ENDPOINT, method="POST", data=json.dumps(data).encode(), headers={"Content-Type": "application/json"})
    try:
        response = urlopen(request, timeout=3)
    except HTTPError as error:
        response = error
    with response:
        assert response.status == expected, (name, response.status)
        body = json.load(response)
    assert body.get("route") == route, (name, body)
    if route:
        assert body["thresholdEUR"] == 10000 and body["ruleVersion"] == "V1.0" and body["simulation"] is True
    else:
        assert body == {"error": "invalid_fixture"}
    print(f"OK: {name} (HTTP {expected})")
