import asyncio
import httpx
from app.main import app


async def _run_api_checks():
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            api_root = await client.get("/api")
            assert api_root.status_code == 200
            assert api_root.json()["status"] == "ok"

            health = await client.get("/api/health")
            assert health.status_code == 200
            assert health.json()["status"] == "ok"
            assert health.json()["modelReady"] is True

            trains = await client.get("/api/trains")
            assert trains.status_code == 200
            data = trains.json()
            assert len(data) >= 6
            assert any(t["trainNumber"] == "12952" for t in data)

            filtered = await client.get("/api/trains?q=12952")
            assert filtered.status_code == 200
            assert len(filtered.json()) == 1

            # Verify dynamic lookup for ANY train & station from all 3,892 trains / 4,735 stations
            any_train = await client.get("/api/trains/17020")
            assert any_train.status_code == 200
            assert any_train.json()["trainNumber"] == "17020"
            assert len(any_train.json()["stops"]) >= 2

            any_station = await client.get("/api/stations?q=Jaipur")
            assert any_station.status_code == 200
            assert any(s["code"] == "JP" for s in any_station.json())

            nearest_indore = await client.get("/api/stations/nearest?lat=22.7196&lon=75.8577")
            assert nearest_indore.status_code == 200
            assert nearest_indore.json()["code"] == "INDB"

            suggestions = await client.get("/api/stations/suggest?q=Indore")
            assert suggestions.status_code == 200
            assert any(s["code"] == "INDB" for s in suggestions.json())

            detail = await client.get("/api/trains/12952")
            assert detail.status_code == 200
            assert len(detail.json()["stops"]) > 0
            assert len(detail.json()["coaches"]) > 0

            stations = await client.get("/api/stations")
            assert stations.status_code == 200
            assert len(stations.json()) >= 4

            pnr = await client.get("/api/pnr/2849103841")
            assert pnr.status_code == 200
            assert pnr.json()["trainNumber"] == "12952"

            bad_pnr = await client.get("/api/pnr/12345")
            assert bad_pnr.status_code == 400

            created = await client.post(
                "/api/notifications",
                json={
                    "title": "Test Track Advisory",
                    "message": "Speed restriction near Bharuch.",
                    "severity": "warning",
                    "portal": "passenger",
                },
            )
            assert created.status_code == 201
            notes = (await client.get("/api/notifications?portal=passenger")).json()
            assert any(n["title"] == "Test Track Advisory" for n in notes)

            pred = await client.post(
                "/api/predict",
                json={
                    "trainNumber": "12901",
                    "scheduledMinutes": 1140,
                    "currentDelay": 32,
                    "distanceRemaining": 240,
                    "stopsRemaining": 4,
                    "routeHistoricalDelay": 18,
                    "weather": "heavy_rain",
                    "congestion": "high",
                    "season": "monsoon",
                    "trainType": "Rajdhani & Tejas",
                },
            )
            assert pred.status_code == 200
            body = pred.json()
            assert body["predictedRemainingMinutes"] > 0
            assert "GradientBoostingRegressor" in body["modelUsed"]

            overview = await client.get("/api/admin/overview")
            assert overview.status_code == 200
            ov = overview.json()
            assert len(ov["modelComparison"]) == 4
            assert len(ov["featureImportance"]) > 0

            override = await client.post(
                "/api/admin/trains/12954/override",
                json={"delayMinutes": 35},
            )
            assert override.status_code == 200
            assert override.json()["delayMinutes"] == 35

            recalc = await client.post("/api/admin/trains/12952/recalculate")
            assert recalc.status_code == 200
            assert recalc.json()["trainNumber"] == "12952"

            csv_bytes = (
                b"Train_Number,Current_Delay_Minutes,Actual_Arrival_Time\n"
                b"12952,5,08:40\n"
            )
            val_resp = await client.post(
                "/api/admin/dataset/validate",
                files={"file": ("test.csv", csv_bytes, "text/csv")},
            )
            assert val_resp.status_code == 200
            assert "Actual_Arrival_Time" in val_resp.json()["leakageHits"]


def test_full_railpulse_api_workflow():
    asyncio.run(_run_api_checks())
