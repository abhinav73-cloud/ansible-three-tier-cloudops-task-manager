
import os
from flask import Flask, request, jsonify
import pymysql
from pymysql.cursors import DictCursor

app = Flask(__name__)

DB_CONFIG = {
    "host": os.environ.get("DB_HOST"),
    "user": os.environ.get("DB_USER"),
    "password": os.environ.get("DB_PASSWORD"),
    "database": os.environ.get("DB_NAME", "three_tier_db"),
    "port": int(os.environ.get("DB_PORT", 3306)),
    "cursorclass": DictCursor,
    "connect_timeout": 5,
    "autocommit": True
}


def get_db_connection():
    return pymysql.connect(**DB_CONFIG)


@app.route("/api/health", methods=["GET"])
def health():
    try:
        connection = get_db_connection()
        connection.close()
        return jsonify({
            "status": "healthy",
            "database": "connected"
        }), 200
    except Exception:
        app.logger.exception("Health check failed")
        return jsonify({
            "status": "unhealthy",
            "database": "disconnected"
        }), 503


@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM tasks ORDER BY created_at DESC")
            tasks = cursor.fetchall()
        connection.close()
        return jsonify(tasks), 200
    except Exception:
        app.logger.exception("Failed to fetch tasks")
        return jsonify({"error": "Unable to fetch tasks"}), 500


@app.route("/api/tasks", methods=["POST"])
def create_task():
    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    description = data.get("description", "").strip()
    priority = data.get("priority", "Medium")

    if not title:
        return jsonify({"error": "Task title is required"}), 400

    if priority not in ["Low", "Medium", "High"]:
        return jsonify({"error": "Invalid priority"}), 400

    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO tasks (title, description, priority, status)
                VALUES (%s, %s, %s, 'Pending')
                """,
                (title, description, priority)
            )
            task_id = cursor.lastrowid
        connection.close()

        return jsonify({
            "message": "Task created successfully",
            "id": task_id
        }), 201
    except Exception:
        app.logger.exception("Failed to create task")
        return jsonify({"error": "Unable to create task"}), 500


@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    data = request.get_json(silent=True) or {}

    allowed_statuses = ["Pending", "In Progress", "Completed"]
    allowed_priorities = ["Low", "Medium", "High"]

    try:
        connection = get_db_connection()

        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM tasks WHERE id = %s", (task_id,))
            task = cursor.fetchone()

            if not task:
                connection.close()
                return jsonify({"error": "Task not found"}), 404

            title = data.get("title", task["title"])
            description = data.get("description", task["description"])
            status = data.get("status", task["status"])
            priority = data.get("priority", task["priority"])

            if not isinstance(title, str) or not title.strip():
                connection.close()
                return jsonify({"error": "Task title is required"}), 400

            if status not in allowed_statuses:
                connection.close()
                return jsonify({"error": "Invalid status"}), 400

            if priority not in allowed_priorities:
                connection.close()
                return jsonify({"error": "Invalid priority"}), 400

            cursor.execute(
                """
                UPDATE tasks
                SET title = %s, description = %s,
                    status = %s, priority = %s
                WHERE id = %s
                """,
                (
                    title.strip(),
                    description,
                    status,
                    priority,
                    task_id
                )
            )

        connection.close()
        return jsonify({"message": "Task updated successfully"}), 200

    except Exception:
        app.logger.exception("Failed to update task")
        return jsonify({"error": "Unable to update task"}), 500


@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    try:
        connection = get_db_connection()

        with connection.cursor() as cursor:
            cursor.execute("DELETE FROM tasks WHERE id = %s", (task_id,))
            deleted = cursor.rowcount

        connection.close()

        if deleted == 0:
            return jsonify({"error": "Task not found"}), 404

        return jsonify({"message": "Task deleted successfully"}), 200

    except Exception:
        app.logger.exception("Failed to delete task")
        return jsonify({"error": "Unable to delete task"}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
