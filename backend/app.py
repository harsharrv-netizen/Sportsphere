import os
import sqlite3
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory

# Paths for the project root (frontend) and SQLite database
BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = Path(__file__).resolve().parent / "sportsphere.db"

app = Flask(__name__)

# Default 15 sports events used to seed SQLite on first run (and on Reset Defaults)
DEFAULT_EVENTS = [
    {
        "name": "Premier T20 Night Clash",
        "sport": "Cricket",
        "date": "Sat, 16 Jan 2027",
        "timing": "7:30 PM - 11:00 PM IST",
        "venue": "Wankhede Stadium, Mumbai",
        "price": 799,
        "description": "Watch top national strikers and express pace bowlers collide under the floodlights in a high-scoring 20-over thriller with live fan-zone entertainment.",
    },
    {
        "name": "Champions ODI Series Opener",
        "sport": "Cricket",
        "date": "Fri, 22 Jan 2027",
        "timing": "1:30 PM - 9:30 PM IST",
        "venue": "M. Chinnaswamy Stadium, Bengaluru",
        "price": 999,
        "description": "Day-night 50-over showdown featuring classic batting partnerships, tactical middle-overs spin duels, and an electric finish under lights.",
    },
    {
        "name": "Legends T20 Eliminator",
        "sport": "Cricket",
        "date": "Thu, 28 Jan 2027",
        "timing": "7:00 PM - 10:30 PM IST",
        "venue": "Eden Gardens, Kolkata",
        "price": 699,
        "description": "Knockout pressure in front of a roaring Kolkata crowd as two playoff contenders battle for a spot in the grand final.",
    },
    {
        "name": "Super League Derby Night",
        "sport": "Football",
        "date": "Sun, 31 Jan 2027",
        "timing": "8:00 PM - 10:00 PM IST",
        "venue": "Kanteerava Stadium, Bengaluru",
        "price": 599,
        "description": "Ninety minutes of non-stop tactical football, roaring supporter stands, and championship points on the line in the season's biggest club rivalry.",
    },
    {
        "name": "National Cup Quarterfinal",
        "sport": "Football",
        "date": "Wed, 03 Feb 2027",
        "timing": "5:30 PM - 7:30 PM IST",
        "venue": "Salt Lake Stadium, Kolkata",
        "price": 499,
        "description": "Do-or-die cup knockout action featuring extra-time drama, fast wing play, and passionate tifos inside India's iconic football cauldron.",
    },
    {
        "name": "Coastal City FC vs Capital United",
        "sport": "Football",
        "date": "Sat, 06 Feb 2027",
        "timing": "7:30 PM - 9:30 PM IST",
        "venue": "Jawaharlal Nehru Stadium, Kochi",
        "price": 549,
        "description": "High-tempo weekend clash under the Kochi floodlights with end-to-end counterattacks and a sea of yellow fan energy.",
    },
    {
        "name": "Pro Kabaddi Arena Showdown",
        "sport": "Kabaddi",
        "date": "Tue, 09 Feb 2027",
        "timing": "7:00 PM - 8:30 PM IST",
        "venue": "Thyagaraj Indoor Arena, Delhi",
        "price": 399,
        "description": "Feel the raw intensity on the mat as elite raiders and iron-wall defenders battle for do-or-die points in an electric indoor arena atmosphere.",
    },
    {
        "name": "Mat Masters Double-Header",
        "sport": "Kabaddi",
        "date": "Fri, 12 Feb 2027",
        "timing": "8:00 PM - 9:30 PM IST",
        "venue": "Gachibowli Indoor Arena, Hyderabad",
        "price": 449,
        "description": "Non-stop super tackles, acrobatic bonus raids, and high-stakes tie-breakers under roaring Hyderabad indoor spotlights.",
    },
    {
        "name": "Kabaddi Champions Qualifier",
        "sport": "Kabaddi",
        "date": "Mon, 15 Feb 2027",
        "timing": "7:30 PM - 9:00 PM IST",
        "venue": "Netaji Indoor Stadium, Kolkata",
        "price": 499,
        "description": "Playoff qualifier heat where every all-out swings the scoreboard and top league raiders chase golden-raid glory.",
    },
    {
        "name": "All-India Badminton Open Finals",
        "sport": "Badminton",
        "date": "Thu, 18 Feb 2027",
        "timing": "6:30 PM - 9:30 PM IST",
        "venue": "Gachibowli Indoor Stadium, Hyderabad",
        "price": 499,
        "description": "Witness lightning-fast smashes, razor-sharp net rallies, and world-ranked singles and doubles stars competing for the championship crown.",
    },
    {
        "name": "Super 500 Mixed Doubles Clash",
        "sport": "Badminton",
        "date": "Sun, 21 Feb 2027",
        "timing": "4:00 PM - 7:00 PM IST",
        "venue": "KD Jadhav Indoor Hall, New Delhi",
        "price": 449,
        "description": "Rapid-fire front-court interceptions and three-game marathons featuring top international mixed doubles pairings.",
    },
    {
        "name": "Shuttle Masters Semifinal Night",
        "sport": "Badminton",
        "date": "Sat, 27 Feb 2027",
        "timing": "6:00 PM - 9:00 PM IST",
        "venue": "Padukone-Dravid Centre, Bengaluru",
        "price": 599,
        "description": "Prime-time semifinal court action with high-speed jump smashes and tight deuce finishes in Bengaluru.",
    },
    {
        "name": "Pro Basketball Slam Night",
        "sport": "Basketball",
        "date": "Tue, 02 Mar 2027",
        "timing": "7:30 PM - 9:45 PM IST",
        "venue": "NSCI Dome, Mumbai",
        "price": 549,
        "description": "High-flying dunks, clutch three-pointers, and court-side music energy as top franchise squads clash in an action-packed four-quarter showdown.",
    },
    {
        "name": "3x3 Street & Arena Challenge",
        "sport": "Basketball",
        "date": "Fri, 05 Mar 2027",
        "timing": "5:00 PM - 8:00 PM IST",
        "venue": "JLN Indoor Stadium, Chennai",
        "price": 399,
        "description": "Fast-paced 12-second shot-clock half-court battles with DJ sets, ankle-breaking crossovers, and buzzer-beater finishes.",
    },
    {
        "name": "All-Star Dunk & Three-Point Gala",
        "sport": "Basketball",
        "date": "Sun, 14 Mar 2027",
        "timing": "7:00 PM - 9:30 PM IST",
        "venue": "Indira Gandhi Arena, New Delhi",
        "price": 649,
        "description": "Showcase weekend featuring the Slam Dunk contest, Three-Point Shootout, and an exhibition All-Star match under lights.",
    },
]


def get_db_connection():
    """Open a SQLite connection with dictionary-like row access."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def seed_default_events(conn):
    """Insert the 15 default SportSphere events into SQLite."""
    conn.executemany(
        """
        INSERT INTO events (name, sport, date, timing, venue, price, description)
        VALUES (:name, :sport, :date, :timing, :venue, :price, :description)
        """,
        DEFAULT_EVENTS,
    )


def init_db():
    """Create database tables if needed and seed default events once."""
    with get_db_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                sport TEXT NOT NULL,
                date TEXT NOT NULL,
                timing TEXT NOT NULL,
                venue TEXT NOT NULL,
                price INTEGER NOT NULL,
                description TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS bookings (
                id TEXT PRIMARY KEY,
                event_title TEXT NOT NULL,
                sport TEXT NOT NULL,
                date TEXT NOT NULL,
                venue TEXT NOT NULL,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                tier TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                total_amount INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        count = conn.execute("SELECT COUNT(*) FROM events").fetchone()[0]
        if count == 0:
            seed_default_events(conn)
        conn.commit()


# Initialize SQLite when the module loads (works for both `python app.py` and gunicorn)
init_db()


@app.after_request
def add_cors_headers(response):
    """Allow local file:// pages and external clients to call API routes smoothly."""
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return response


# ================= FRONTEND STATIC FILE ROUTES =================
@app.route("/")
def serve_homepage():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/style.css")
def serve_css():
    return send_from_directory(BASE_DIR, "style.css")


@app.route("/script.js")
def serve_js():
    return send_from_directory(BASE_DIR, "script.js")


@app.route("/images/<path:filename>")
def serve_images(filename):
    return send_from_directory(BASE_DIR / "images", filename)


@app.route("/health")
def health():
    return jsonify({
        "message": "Welcome to SportSphere!",
        "status": "Backend is running successfully with SQLite persistence",
    })


# ================= EVENTS API (PUBLIC + ADMIN DEMO) =================
@app.route("/events", methods=["GET", "POST", "OPTIONS"])
def handle_events():
    if request.method == "OPTIONS":
        return ("", 204)

    if request.method == "GET":
        with get_db_connection() as conn:
            rows = conn.execute(
                "SELECT id, name, sport, date, timing, venue, price, description FROM events ORDER BY id ASC"
            ).fetchall()
        return jsonify([dict(row) for row in rows])

    data = request.get_json(silent=True) or {}
    required = ["name", "sport", "date", "timing", "venue", "price", "description"]
    missing = [field for field in required if not str(data.get(field, "")).strip()]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    try:
        price = int(data["price"])
    except (TypeError, ValueError):
        return jsonify({"error": "Price must be a valid integer"}), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO events (name, sport, date, timing, venue, price, description)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(data["name"]).strip(),
                str(data["sport"]).strip(),
                str(data["date"]).strip(),
                str(data["timing"]).strip(),
                str(data["venue"]).strip(),
                price,
                str(data["description"]).strip(),
            ),
        )
        conn.commit()
        created = conn.execute(
            "SELECT id, name, sport, date, timing, venue, price, description FROM events WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()
    return jsonify(dict(created)), 201


@app.route("/events/<int:event_id>", methods=["PUT", "DELETE", "OPTIONS"])
def handle_single_event(event_id):
    if request.method == "OPTIONS":
        return ("", 204)

    if request.method == "DELETE":
        with get_db_connection() as conn:
            conn.execute("DELETE FROM events WHERE id = ?", (event_id,))
            conn.commit()
        return jsonify({"message": "Event deleted", "id": event_id})

    data = request.get_json(silent=True) or {}
    required = ["name", "sport", "date", "timing", "venue", "price", "description"]
    missing = [field for field in required if not str(data.get(field, "")).strip()]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    try:
        price = int(data["price"])
    except (TypeError, ValueError):
        return jsonify({"error": "Price must be a valid integer"}), 400

    with get_db_connection() as conn:
        conn.execute(
            """
            UPDATE events
            SET name = ?, sport = ?, date = ?, timing = ?, venue = ?, price = ?, description = ?
            WHERE id = ?
            """,
            (
                str(data["name"]).strip(),
                str(data["sport"]).strip(),
                str(data["date"]).strip(),
                str(data["timing"]).strip(),
                str(data["venue"]).strip(),
                price,
                str(data["description"]).strip(),
                event_id,
            ),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT id, name, sport, date, timing, venue, price, description FROM events WHERE id = ?",
            (event_id,),
        ).fetchone()
    if updated is None:
        return jsonify({"error": "Event not found"}), 404
    return jsonify(dict(updated))


@app.route("/events/reset", methods=["POST", "OPTIONS"])
def reset_events():
    if request.method == "OPTIONS":
        return ("", 204)

    with get_db_connection() as conn:
        conn.execute("DELETE FROM events")
        seed_default_events(conn)
        conn.commit()
        rows = conn.execute(
            "SELECT id, name, sport, date, timing, venue, price, description FROM events ORDER BY id ASC"
        ).fetchall()
    return jsonify([dict(row) for row in rows])


# ================= BOOKINGS API =================
@app.route("/bookings", methods=["GET", "POST", "OPTIONS"])
def handle_bookings():
    if request.method == "OPTIONS":
        return ("", 204)

    if request.method == "GET":
        with get_db_connection() as conn:
            rows = conn.execute(
                """
                SELECT id, event_title AS eventTitle, sport, date, venue, name, email,
                       tier, quantity, total_amount AS totalAmount
                FROM bookings
                ORDER BY rowid DESC
                """
            ).fetchall()
        return jsonify([dict(row) for row in rows])

    data = request.get_json(silent=True) or {}
    required_fields = ["id", "eventTitle", "sport", "name", "email", "quantity", "totalAmount"]
    missing = [field for field in required_fields if field not in data]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    with get_db_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO bookings
                (id, event_title, sport, date, venue, name, email, tier, quantity, total_amount)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(data["id"]),
                str(data["eventTitle"]),
                str(data["sport"]),
                str(data.get("date", "")),
                str(data.get("venue", "")),
                str(data["name"]),
                str(data["email"]),
                str(data.get("tier", "Standard Stand")),
                int(data["quantity"]),
                int(data["totalAmount"]),
            ),
        )
        conn.commit()
    return jsonify({"message": "Demo booking saved", "booking": data}), 201


@app.route("/bookings/<booking_id>", methods=["DELETE", "OPTIONS"])
def delete_booking(booking_id):
    if request.method == "OPTIONS":
        return ("", 204)

    with get_db_connection() as conn:
        conn.execute("DELETE FROM bookings WHERE id = ?", (booking_id,))
        conn.commit()
    return jsonify({"message": "Booking cancelled", "id": booking_id})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True, use_reloader=False)
