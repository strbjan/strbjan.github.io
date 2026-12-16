"""Loopback-only acceptance tests; uses synthetic data and does not send notifications."""
import concurrent.futures
import json
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE="http://127.0.0.1:18897/freigabe"
def invoke(path,payload=None):
    data=None if payload is None else json.dumps(payload).encode()
    req=Request(BASE+path,method="GET" if data is None else "POST",data=data,headers={"Content-Type":"application/json"})
    try:r=urlopen(req,timeout=4)
    except HTTPError as ex:r=ex
    with r:return r.status,json.load(r)
def run(path,payload=None,status=200):
    actual,result=invoke(path,payload)
    assert actual==status,(path,actual,result)
    return result
def passed(text):print("OK:",text)
seed=dict(requestId="FA-FULL",cost=14750,external=True,data=True)
assert run("/pruefpfad",seed)==dict(route=["fach","sec","privacy","budget"],ruleVersion="V1.0",thresholdEUR=10000,simulation=True)
passed("Vorschau verarbeitet alle Prüfregeln und gibt keine Eingabefelder aus")
with concurrent.futures.ThreadPoolExecutor(8) as pool:
    responses=list(pool.map(lambda _:invoke("/antraege",seed),range(8)))
assert sorted(x[0] for x in responses)==[200]*7+[201]
assert len(run("/antraege/FA-FULL")["audit"])==2
assert run("/antraege",{**seed,"cost":200},409)["error"]=="conflicting_submission"
passed("Acht parallele Einreichungen erzeugen eine Akte; abweichende Dublette wird abgewiesen")
def decision(role,id,case="FA-FULL",outcome="approved",reason="Fiktives Prüfergebnis"):
    return dict(requestId=case,decisionId=id,role=role,outcome=outcome,reason=reason)
run("/entscheidung",decision("budget","D-99"),409)
run("/entscheidung",decision("fach","D-01",reason=" "),422)
assert run("/antraege/FA-FULL")["nextRole"]=="fach"
passed("Falsche Reihenfolge und leere Begründung werden blockiert")
first=decision("fach","D-01")
assert run("/entscheidung",first)["nextRole"]=="sec"
assert run("/entscheidung",first)["replayed"] is True
run("/entscheidung",{**first,"reason":"Anderer Inhalt"},409)
assert run("/antraege/FA-FULL")["nextRole"]=="sec"
passed("Wiederholte Freigabe lässt Station unverändert; abweichende Kopie wird abgewiesen")
for role,i in [("sec",2),("privacy",3),("budget",4)]:
    result=run("/entscheidung",decision(role,f"D-0{i}"))
assert result["status"]=="approved" and result["delivery"]["status"]=="queued"
passed("Vier Entscheidungen führen zu einem Zustellauftrag")
failed=dict(requestId="FA-FULL",attemptId="V-01",outcome="temporary_error")
res=run("/zustellung",failed)
assert res["status"]=="approved" and res["delivery"]["status"]=="temporary_error"
assert run("/zustellung",failed)["replayed"] is True
sent=dict(requestId="FA-FULL",attemptId="V-02",outcome="delivered")
res=run("/zustellung",sent)
assert res["delivery"]["attempts"]==2
assert [e["actor"] for e in res["audit"] if e["action"]=="decision"]==["fach","sec","privacy","budget"]
assert run("/zustellung",sent)["replayed"] is True
run("/zustellung",{**sent,"attemptId":"V-03"},409)
passed("Zustellfehler und Retry verändern keine Freigabe und buchen erfolgreich nur einen Zustellabschluss")
deny=dict(requestId="FA-DENY",cost=200,external=True,data=False)
run("/antraege",deny,201)
run("/entscheidung",decision("fach","D-11","FA-DENY"))
res=run("/entscheidung",decision("sec","D-12","FA-DENY","rejected","Testregel nicht erfüllt"))
assert res["status"]=="rejected" and res["nextRole"] is None and res["delivery"] is None
run("/zustellung",{**sent,"requestId":"FA-DENY"},409)
assert run("/antraege/FA-DENY")==res
passed("Ablehnung stoppt Folgeschritte und erzeugt keinen Zustellauftrag")
run("/antraege/FA-MISSING",status=404)
run("/antraege",{**seed,"requestId":"__proto__"},422)
passed("Unbekannte Akte und ungültige Einreichungs-ID liefern klare Fehler")
with open("NACHWEIS-AKTE-FA-FULL.json","w",encoding="utf-8") as f:
    json.dump(run("/antraege/FA-FULL"),f,ensure_ascii=False,indent=2);f.write("\n")
