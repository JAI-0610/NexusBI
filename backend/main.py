# NexusBI Backend — FastAPI
# Pipeline: user prompt → Gemini LLM → SQL → SQLite/CSV → JSON response
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import sqlite3, csv, io, json, os, hashlib, time, re, tempfile, codecs
from datetime import datetime, timedelta
import google.generativeai as genai
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# ─── Config ───────────────────────────────────────────────────────────────────
# API key updated as requested
GEMINI_API_KEY = "AIzaSyConOoOdMpt1v0Xef9uR6Lebg5Hg-kVBSg"
DB_PATH = os.getenv("DB_PATH", "./nexusbi1.db")
SECRET_KEY = os.getenv("SECRET_KEY", "nexusbi1-secret-change-in-prod")

genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel("gemini-2.5-flash")

app = FastAPI(title="NexusBI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Database Init ─────────────────────────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def init_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    c = conn.cursor()

    # Users table
    c.execute("""CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'analyst',
        organization TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )""")

    # Datasets metadata table
    c.execute("""CREATE TABLE IF NOT EXISTS datasets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        table_name TEXT NOT NULL,
        schema_json TEXT NOT NULL,
        row_count INTEGER DEFAULT 0,
        user_id INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )""")

    # Chat history table
    c.execute("""CREATE TABLE IF NOT EXISTS chat_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        sql_query TEXT,
        chart_config TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )""")

    # Seed sample sales dataset
    c.execute("""CREATE TABLE IF NOT EXISTS sales_data (
        id INTEGER PRIMARY KEY,
        date TEXT, region TEXT, product TEXT, category TEXT,
        revenue REAL, units INTEGER, sales_rep TEXT, profit REAL
    )""")

    # Check if already seeded
    count = c.execute("SELECT COUNT(*) FROM sales_data").fetchone()[0]
    if count == 0:
        import random
        random.seed(42)
        regions = ["North", "South", "East", "West", "Central"]
        products = ["Widget Pro", "DataSync", "CloudBase", "FlowMax", "VaultKit"]
        categories = ["Software", "Hardware", "Services", "Consulting", "Support"]
        reps = ["Alice Kim", "Bob Zhang", "Carol Singh", "David Lee", "Eva Torres"]

        rows = []
        base = datetime(2024, 1, 1)
        for i in range(500):
            d = base + timedelta(days=random.randint(0, 364))
            rev = round(random.uniform(1000, 50000), 2)
            rows.append((
                i+1, d.strftime("%Y-%m-%d"),
                random.choice(regions), random.choice(products),
                random.choice(categories), rev,
                random.randint(1, 100), random.choice(reps),
                round(rev * random.uniform(0.1, 0.4), 2)
            ))

        c.executemany(
            "INSERT INTO sales_data VALUES (?,?,?,?,?,?,?,?,?)", rows
        )

        # Register dataset
        schema = [
            {"name": "id", "type": "integer"},
            {"name": "date", "type": "date"},
            {"name": "region", "type": "string"},
            {"name": "product", "type": "string"},
            {"name": "category", "type": "string"},
            {"name": "revenue", "type": "number"},
            {"name": "units", "type": "integer"},
            {"name": "sales_rep", "type": "string"},
            {"name": "profit", "type": "number"},
        ]
        c.execute(
            "INSERT INTO datasets (name, table_name, schema_json, row_count) VALUES (?,?,?,?)",
            ("Sales Data 2024", "sales_data", json.dumps(schema), 500)
        )

    conn.commit()
    conn.close()

init_db()

# ─── Auth ──────────────────────────────────────────────────────────────────────
def hash_password(pw: str) -> str:
    return hashlib.sha256((pw + SECRET_KEY).encode()).hexdigest()

def make_token(user_id: int, email: str) -> str:
    payload = f"{user_id}:{email}:{int(time.time())}"
    sig = hashlib.sha256((payload + SECRET_KEY).encode()).hexdigest()[:16]
    return f"{payload}:{sig}"

class SignupRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str = "analyst"
    organization: str = ""

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/api/auth/signup")
async def signup(req: SignupRequest, db: sqlite3.Connection = Depends(get_db)):
    try:
        db.execute(
            "INSERT INTO users (name, email, password_hash, role, organization) VALUES (?,?,?,?,?)",
            (req.name, req.email, hash_password(req.password), req.role, req.organization)
        )
        db.commit()
        user = db.execute("SELECT * FROM users WHERE email=?", (req.email,)).fetchone()
        token = make_token(user["id"], user["email"])
        return {"token": token, "user": {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}}
    except sqlite3.IntegrityError:
        raise HTTPException(400, "Email already registered")

@app.post("/api/auth/login")
async def login(req: LoginRequest, db: sqlite3.Connection = Depends(get_db)):
    user = db.execute("SELECT * FROM users WHERE email=?", (req.email,)).fetchone()
    if not user or user["password_hash"] != hash_password(req.password):
        raise HTTPException(401, "Invalid credentials")
    token = make_token(user["id"], user["email"])
    return {"token": token, "user": {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}}

# ─── Datasets ──────────────────────────────────────────────────────────────────
@app.get("/api/datasets")
async def list_datasets(db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute("SELECT * FROM datasets ORDER BY created_at DESC").fetchall()
    return [dict(r) for r in rows]

@app.post("/api/datasets/upload")
async def upload_csv(file: UploadFile = File(...), db: sqlite3.Connection = Depends(get_db)):
    """Parse uploaded CSV, infer types, store in SQLite as new table, register metadata."""
    
    # Save to temp file to avoid out-of-memory errors for huge files (like 900MB)
    with tempfile.NamedTemporaryFile(delete=False, suffix=".csv") as tmp:
        while chunk := await file.read(8192 * 1024):
            tmp.write(chunk)
        tmp_path = tmp.name

    try:
        with codecs.open(tmp_path, "r", encoding="utf-8-sig", errors="replace") as f:
            reader = csv.DictReader(f)
            headers = reader.fieldnames
            if not headers:
                raise HTTPException(400, "Empty or invalid CSV file")
            
            # Read first 20 rows for preview and schema inference
            sample_rows = []
            for i, row in enumerate(reader):
                sample_rows.append(row)
                if i >= 19:
                    break

        if not sample_rows:
            raise HTTPException(400, "CSV file has no data rows")

        # Infer types from first 20 rows
        def infer_type(col: str, sample_rows: list) -> str:
            vals = [r.get(col, "") for r in sample_rows if r.get(col, "").strip()]
            if not vals:
                return "string"
            # Try number
            try:
                [float(v) for v in vals]
                return "number" if any("." in v for v in vals) else "integer"
            except:
                pass
            # Try date
            date_patterns = [r"\d{4}-\d{2}-\d{2}", r"\d{2}/\d{2}/\d{4}"]
            if any(re.match(p, vals[0]) for p in date_patterns):
                return "date"
            return "string"

        schema = [{"name": h, "type": infer_type(h, sample_rows)} for h in headers]

        # Create sanitized table name
        base_name = re.sub(r"[^a-z0-9_]", "_", file.filename.lower().replace(".csv", ""))
        table_name = f"csv_{base_name}_{int(time.time())}"

        # Build CREATE TABLE
        type_map = {"string": "TEXT", "number": "REAL", "integer": "INTEGER", "date": "TEXT"}
        cols_sql = ", ".join(f'"{c["name"]}" {type_map.get(c["type"], "TEXT")}' for c in schema)
        db.execute(f'CREATE TABLE IF NOT EXISTS "{table_name}" ({cols_sql})')

        # Insert rows in chunks of 50,000 to save memory and speed it up
        placeholders = ", ".join(["?" for _ in headers])
        col_names = ", ".join(f'"{h}"' for h in headers)
        insert_sql = f'INSERT INTO "{table_name}" ({col_names}) VALUES ({placeholders})'
        
        total_rows = 0
        batch = []
        with codecs.open(tmp_path, "r", encoding="utf-8-sig", errors="replace") as f:
            reader = csv.DictReader(f)
            for row in reader:
                vals = [row.get(h, None) for h in headers]
                batch.append(vals)
                total_rows += 1
                
                if len(batch) >= 50000:
                    db.executemany(insert_sql, batch)
                    batch = []
            
            # Insert remaining
            if batch:
                db.executemany(insert_sql, batch)

        db.execute(
            "INSERT INTO datasets (name, table_name, schema_json, row_count) VALUES (?,?,?,?)",
            (file.filename, table_name, json.dumps(schema), total_rows)
        )
        db.commit()

        dataset_id = db.execute("SELECT last_insert_rowid()").fetchone()[0]
        preview = [dict(zip(headers, [r.get(h) for h in headers])) for r in sample_rows[:5]]

        return {
            "id": dataset_id,
            "name": file.filename,
            "table_name": table_name,
            "schema": schema,
            "row_count": total_rows,
            "preview": preview
        }
    finally:
        os.remove(tmp_path)

@app.get("/api/datasets/{dataset_id}/preview")
async def preview_dataset(dataset_id: int, db: sqlite3.Connection = Depends(get_db)):
    ds = db.execute("SELECT * FROM datasets WHERE id=?", (dataset_id,)).fetchone()
    if not ds:
        raise HTTPException(404, "Dataset not found")
    schema = json.loads(ds["schema_json"])
    table = ds["table_name"]
    rows = db.execute(f'SELECT * FROM "{table}" LIMIT 10').fetchall()
    headers = [c["name"] for c in schema]
    return {
        "schema": schema,
        "preview": [dict(zip(headers, list(r))) for r in rows]
    }

# ─── LLM Service ───────────────────────────────────────────────────────────────
def build_system_prompt(schema: list, table_name: str, sample_values: dict = None) -> str:
    """Construct the Gemini system prompt with schema and instructions."""
    schema_desc = "\n".join(
        f"  - {c['name']} ({c['type']})" for c in schema
    )
    sample_str = ""
    if sample_values:
        sample_str = f"\nSample values: {json.dumps(sample_values, default=str)[:500]}"

    return f"""You are NexusBI, an expert business intelligence assistant.

AVAILABLE TABLE: "{table_name}"
COLUMNS:
{schema_desc}{sample_str}

Your job: given a natural language question, produce a JSON response with these exact keys:
{{
  "sql": "SELECT ... FROM \"{table_name}\" ...",
  "chart_type": "bar|line|area|pie|donut|scatter|table",
  "x_axis": "column_name_or_null",
  "y_axis": "column_name_or_null",
  "series": "column_name_for_grouping_or_null",
  "title": "Human-readable chart title",
  "insights": ["Bullet insight 1", "Bullet insight 2", "Bullet insight 3"],
  "error": null
}}

RULES:
1. SQL must be valid SQLite SELECT only. No INSERT/UPDATE/DELETE/DROP.
2. Reference only columns that exist in the schema above.
3. For time-series questions → chart_type: "area" or "line"
4. For ranking/comparison → chart_type: "bar"
5. For part-of-whole → chart_type: "pie" or "donut"
6. For raw data → chart_type: "table"
7. If the question CANNOT be answered with available columns, return:
   {{"sql": null, "error": "I cannot answer this with the current dataset. Available columns: {', '.join(c['name'] for c in schema)}"}}
8. Always return valid JSON only — no markdown, no explanation outside the JSON.
9. Insights must reference real column names and be business-relevant.
"""

def call_gemini(prompt: str, schema: list, table_name: str, history: list = None) -> dict:
    """Call Gemini with structured prompt, return parsed JSON response."""
    system = build_system_prompt(schema, table_name)

    # Build conversation history for follow-ups
    messages = []
    if history:
        for msg in history[-6:]:  # last 3 turns
            role = "model" if msg["role"] == "assistant" else msg["role"]
            messages.append({"role": role, "parts": [msg["content"]]})

    messages.append({"role": "user", "parts": [f"{system}\n\nQuestion: {prompt}"]})

    try:
        response = model.generate_content(messages)
        text = response.text.strip()

        # Strip markdown fences if present
        text = re.sub(r"^```json\s*", "", text)
        text = re.sub(r"\s*```$", "", text)

        result = json.loads(text)
        return result
    except json.JSONDecodeError as e:
        return {"sql": None, "error": f"LLM returned invalid JSON: {str(e)}"}
    except Exception as e:
        return {"sql": None, "error": f"LLM error: {str(e)}"}

def execute_sql_safely(sql: str, db: sqlite3.Connection, schema: list, table_name: str) -> dict:
    """Validate and execute SQL, return results."""
    if not sql:
        return {"error": "No SQL to execute"}

    # Safety: only SELECT allowed
    stripped = sql.strip().upper()
    if not stripped.startswith("SELECT"):
        return {"error": "Only SELECT queries are allowed"}

    # Validate columns exist
    valid_cols = {c["name"].lower() for c in schema}
    # Simple injection guard: reject if contains dangerous keywords
    danger = ["DROP", "DELETE", "INSERT", "UPDATE", "ALTER", "CREATE", "EXEC"]
    for kw in danger:
        if kw in stripped:
            return {"error": f"Forbidden keyword: {kw}"}

    try:
        cursor = db.execute(sql)
        cols = [d[0] for d in cursor.description]
        rows = cursor.fetchall()
        data = [dict(zip(cols, row)) for row in rows]
        return {"columns": cols, "data": data, "row_count": len(data)}
    except sqlite3.Error as e:
        return {"error": f"SQL error: {str(e)}"}

# ─── Chat / Query Endpoint ─────────────────────────────────────────────────────
class QueryRequest(BaseModel):
    prompt: str
    dataset_id: int = 1
    session_id: str = "default"
    history: Optional[List[Dict]] = []

@app.post("/api/query")
async def run_query(req: QueryRequest, db: sqlite3.Connection = Depends(get_db)):
    """
    Main pipeline:
    1. Load dataset schema
    2. Call Gemini → SQL + chart config + insights
    3. Execute SQL safely
    4. Return combined response for frontend rendering
    """
    # 1. Load dataset
    ds = db.execute("SELECT * FROM datasets WHERE id=?", (req.dataset_id,)).fetchone()
    if not ds:
        raise HTTPException(404, "Dataset not found")

    schema = json.loads(ds["schema_json"])
    table_name = ds["table_name"]

    # 2. Call Gemini
    llm_result = call_gemini(req.prompt, schema, table_name, req.history)

    if llm_result.get("error"):
        # Save to history
        db.execute(
            "INSERT INTO chat_history (session_id, role, content) VALUES (?,?,?)",
            (req.session_id, "assistant", llm_result["error"])
        )
        db.commit()
        return {"error": llm_result["error"], "prompt": req.prompt}

    # 3. Execute SQL
    sql = llm_result.get("sql")
    query_result = execute_sql_safely(sql, db, schema, table_name)

    if query_result.get("error"):
        return {"error": query_result["error"], "sql": sql, "prompt": req.prompt}

    # 4. Anomaly detection (simple spike detection)
    anomalies = detect_anomalies(query_result["data"], llm_result.get("y_axis"))

    # 5. Save to history
    db.execute(
        "INSERT INTO chat_history (session_id, role, content, sql_query, chart_config) VALUES (?,?,?,?,?)",
        (req.session_id, "user", req.prompt, None, None)
    )
    db.execute(
        "INSERT INTO chat_history (session_id, role, content, sql_query, chart_config) VALUES (?,?,?,?,?)",
        (req.session_id, "assistant",
         json.dumps(llm_result.get("insights", [])),
         sql, json.dumps(llm_result))
    )
    db.commit()

    return {
        "prompt": req.prompt,
        "sql": sql,
        "chart_type": llm_result.get("chart_type", "bar"),
        "x_axis": llm_result.get("x_axis"),
        "y_axis": llm_result.get("y_axis"),
        "series": llm_result.get("series"),
        "title": llm_result.get("title", "Query Result"),
        "insights": llm_result.get("insights", []),
        "data": query_result["data"],
        "columns": query_result["columns"],
        "row_count": query_result["row_count"],
        "anomalies": anomalies,
    }

def detect_anomalies(data: list, y_col: str) -> list:
    """Simple z-score anomaly detection on numeric y column."""
    if not data or not y_col:
        return []
    vals = []
    for row in data:
        v = row.get(y_col)
        try:
            vals.append(float(v))
        except:
            pass
    if len(vals) < 4:
        return []
    mean = sum(vals) / len(vals)
    std = (sum((v - mean) ** 2 for v in vals) / len(vals)) ** 0.5
    if std == 0:
        return []
    anomalies = []
    for i, (row, v) in enumerate(zip(data, vals)):
        z = abs(v - mean) / std
        if z > 2.0:
            anomalies.append({
                "index": i,
                "value": v,
                "z_score": round(z, 2),
                "type": "spike" if v > mean else "drop",
                "label": str(list(row.values())[0]) if row else f"Row {i}"
            })
    return anomalies

# ─── KPIs ──────────────────────────────────────────────────────────────────────
@app.get("/api/kpis/{dataset_id}")
async def get_kpis(dataset_id: int, db: sqlite3.Connection = Depends(get_db)):
    """Auto-generate KPIs from numeric columns of the active dataset."""
    ds = db.execute("SELECT * FROM datasets WHERE id=?", (dataset_id,)).fetchone()
    if not ds:
        raise HTTPException(404, "Dataset not found")

    schema = json.loads(ds["schema_json"])
    table = ds["table_name"]
    numeric_cols = [c["name"] for c in schema if c["type"] in ("number", "integer")]
    kpis = []

    for col in numeric_cols[:4]:
        try:
            row = db.execute(
                f'SELECT SUM("{col}") as total, AVG("{col}") as avg, '
                f'COUNT("{col}") as cnt, MAX("{col}") as max_val FROM "{table}"'
            ).fetchone()
            kpis.append({
                "label": col.replace("_", " ").title(),
                "value": row["total"],
                "avg": row["avg"],
                "count": row["cnt"],
                "max": row["max_val"],
            })
        except:
            pass

    return {"kpis": kpis, "dataset": ds["name"]}

# ─── Time Series ───────────────────────────────────────────────────────────────
@app.get("/api/timeseries/{dataset_id}")
async def get_timeseries(dataset_id: int, metric: str = "revenue", db: sqlite3.Connection = Depends(get_db)):
    ds = db.execute("SELECT * FROM datasets WHERE id=?", (dataset_id,)).fetchone()
    if not ds:
        raise HTTPException(404, "Dataset not found")

    schema = json.loads(ds["schema_json"])
    table = ds["table_name"]
    date_col = next((c["name"] for c in schema if c["type"] == "date"), None)
    if not date_col:
        return {"data": []}

    try:
        rows = db.execute(
            f'SELECT strftime("%Y-%m", "{date_col}") as month, '
            f'SUM("{metric}") as value FROM "{table}" '
            f'GROUP BY month ORDER BY month'
        ).fetchall()
        return {"data": [{"month": r["month"], "value": round(r["value"] or 0, 2)} for r in rows]}
    except:
        return {"data": []}

# ─── Chat History ──────────────────────────────────────────────────────────────
@app.get("/api/chat/{session_id}")
async def get_chat(session_id: str, db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute(
        "SELECT * FROM chat_history WHERE session_id=? ORDER BY created_at",
        (session_id,)
    ).fetchall()
    return [dict(r) for r in rows]

@app.delete("/api/chat/{session_id}")
async def clear_chat(session_id: str, db: sqlite3.Connection = Depends(get_db)):
    db.execute("DELETE FROM chat_history WHERE session_id=?", (session_id,))
    db.commit()
    return {"cleared": True}

# ─── Revenue Simulator ─────────────────────────────────────────────────────────
class SimulatorRequest(BaseModel):
    base_revenue: float = 1000000
    marketing_spend: float = 100000
    price_change_pct: float = 0
    churn_rate: float = 5
    growth_rate: float = 10
    months: int = 12

@app.post("/api/simulator")
async def simulate_revenue(req: SimulatorRequest):
    """Compute projected KPIs from sliders — no ML, pure math model."""
    marketing_multiplier = 1 + (req.marketing_spend / req.base_revenue) * 0.8
    price_effect = 1 + (req.price_change_pct / 100) * 0.7
    churn_effect = 1 - (req.churn_rate / 100)
    monthly_growth = (1 + req.growth_rate / 100) ** (1/12)

    projections = []
    revenue = req.base_revenue / 12
    for m in range(1, req.months + 1):
        revenue = revenue * monthly_growth * marketing_multiplier * price_effect * churn_effect
        projections.append({
            "month": m,
            "revenue": round(revenue, 2),
            "profit": round(revenue * 0.28, 2),
            "customers": round(revenue / 450, 0)
        })

    total = sum(p["revenue"] for p in projections)
    return {
        "projections": projections,
        "total_revenue": round(total, 2),
        "total_profit": round(total * 0.28, 2),
        "peak_month": max(projections, key=lambda x: x["revenue"])["month"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)