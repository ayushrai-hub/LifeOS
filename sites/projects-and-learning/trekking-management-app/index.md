# Trekking Management Application

Flask web app for managing treks, staff, and trekker bookings with role-based access for Admin, Trek Staff, and User.

Status: Public code

HTML page: https://life.ayushrai.site/sites/projects-and-learning/trekking-management-app

Intro: not published yet.

Walkthrough: https://www.loom.com/share/5570b14ab6564c17bed1018d7d84a198

## The problem

Trek operators need one place for trek inventory, staff assignment, trekker bookings, and role boundaries. Spreadsheets and ad-hoc forms do not enforce slots, status, or who may approve staff.

## What exists

A public Flask application with Jinja2 templates and Bootstrap 5. Blueprints cover auth, admin, staff, user, and an optional JSON API. SQLite is created by scripts/init_db.py. Demo staff, users, and treks can be seeded locally. pytest covers the flows against an in-memory database.

## Approach and decisions

Keep core flows server-rendered and free of required JavaScript. Enforce RBAC in three roles. Staff cannot use the staff dashboard until an Admin approves them. Booking is gated by trek status and open slots. Trek delete with bookings closes the trek and cancels active bookings instead of hard-deleting history. Chart UI stays optional; aggregates are available as JSON at /api/stats.

## How the system works

Admin seeds exist after init. Staff register and wait for Admin approval. Users search Open treks with free slots and book. Staff update slots and status, manage participants, and start or complete treks. Passwords are hashed. Flash messages and responsive Bootstrap handle the UI. Architecture and API notes live in the repository docs.

## What I did

Application design, Flask blueprints, RBAC, booking rules, SQLite setup and seed scripts, optional REST API, tests, and the public repository.

## What I learned

Role gates and status gates matter more than a chart library. Closing a trek with cancelled bookings preserves history better than a hard delete.

## Current state and next

Keep the case study aligned with the repository. No hosted public URL is claimed here.

## Stack

- [Python](https://docs.python.org/3/)
- [Flask](https://flask.palletsprojects.com/)
- [Jinja2](https://jinja.palletsprojects.com/)
- [Bootstrap](https://getbootstrap.com/docs/5.3/)
- [SQLite](https://sqlite.org/docs.html)

## Links

- [GitHub](https://github.com/ayushrai-hub/treeking-management-app)
- [Loom walkthrough](https://www.loom.com/share/5570b14ab6564c17bed1018d7d84a198)
