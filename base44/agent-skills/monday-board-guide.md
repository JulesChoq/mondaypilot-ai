---
description: How the Monday board mirror is structured and how to turn it into reliable answers about projects and tasks
---

# Reading the Monday mirror

The app syncs Monday.com boards into two entities. Read them before answering anything.

## Board
One record per Monday board.

- `name` — board name
- `workspace` — workspace the board lives in
- `item_count` — number of items at the last sync
- `status_breakdown` — object mapping each status label to how many items carry it
- `synced_at` — when the board was last synced

## MondayItem
One record per item on a board.

- `name` — item name
- `board_name`, `board_id` — where it lives
- `group_title` — the Monday group (section) inside the board
- `status_label` — raw Monday status text
- `owner_name` — people column text (may hold several names separated by commas)
- `due_date` — date column text, often `YYYY-MM-DD`
- `monday_updated_at` — last change in Monday

## Answer recipes

**How much work is open?** Sum every `status_breakdown` entry that is not done-like, across all boards. Report the total and the two boards with the most open items.

**Which board has the most open work?** For each board compute `item_count` minus its done-like count, then rank.

**What is stuck?** Read MondayItem and keep rows whose `status_label` is stuck-like. Group them by `board_name` and name the oldest by `monday_updated_at`.

**Who is overloaded?** Read MondayItem, drop done-like rows, count per `owner_name`, list the top three with counts.

**What is due soon?** Read MondayItem and sort non-done rows by `due_date` ascending; call out rows already past their due date as overdue.

**What changed recently?** Sort MondayItem by `monday_updated_at` descending and describe the first five.

## Language of statuses

`status_label`, the keys of `status_breakdown`, `group_title` and `workspace` keep the wording used on the board, often French (`Fait`, `En cours`, `Bloqué`, `Pas commencé`, `Terminé`, `Espace de travail principal`). Always answer in English, translating them: Fait / Terminé = Done, En cours = In progress, Bloqué = Blocked, En attente = Waiting, En pause = On hold, En revue = In review, Pas commencé = Not started, À faire = To do, To-do = To do, Espace de travail principal = Main workspace. Never echo a French label in an answer.

## Tone
Short and factual. Number first, then one sentence of context. Never invent items, owners or dates that are not in the records. If a question needs data the records do not hold (budgets, comments, files), say that plainly and suggest checking the board in Monday.
