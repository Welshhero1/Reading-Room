# Faster syncing between Jarvis and the Reading Room

Date: 31 Dec 2026. Slice 1 of `curator-and-jarvis.md`. Requirements: REQ-204 to REQ-209. Status: **code built**; the two switches below are turned on after the pull request is merged.

## What changes
An open room already shows a database change at once. The wait is the sync job, which ran once a day at 07:41.

| | Before | After |
|---|---|---|
| Something you tell Jarvis, showing in the room | up to a day | at the next run, up to 2 hours; about 10 minutes once edits start the sync (switch 2) |
| Something you tap in the room, reaching Jarvis | up to a day | at the next run, up to 2 hours in the daytime |

Overnight, taps wait for the 07:41 run.

## Switch 1: every two hours in the daytime (REQ-209)
The same job runs at 07:41, 09:41 and so on to 19:41, London time. Measure what it uses for a week before going hourly.

## Switch 2: an edit starts the sync (REQ-207)
After the Apps Script applies an edit or a new title, it starts the sync job.
- At most once every 10 minutes and 24 times a day.
- The token works for that one job only. It is typed into the script's private settings (Script Properties) and is never in this repository, a chat or a log.
- If a start fails, the script waits longer each time. If the token is refused, it stops asking until `install` or `testSync` is run. The regular runs carry on either way, and edits are still applied to the files.
- Starting a job this way is a research preview of Claude, so it may change. Switch 1 is the safety net.

## What makes frequent runs safe
Everything the job remembers is in one document, `state/drive-sync`.
- **One run at a time (REQ-204).** A run first claims its place. A second run waits, then stops. A run that died gives up its place after 20 minutes.
- **Nothing read twice or missed (REQ-205).** Applied files are remembered by name, not by one time, because several can be applied at the same moment.
- **Early stop (REQ-206).** If the database versions, the edits waiting, the code and the date are all as the last full run left them, the run only records that it checked.
- **A daily private copy (REQ-208).** Before the first writes of the day the job saves the database to a private Drive folder and keeps 14 days.

## The order of one run
1. Read `state`, then `sync-run.js claim`. Turned away: wait 5 minutes and try again, five times, which is longer than a dead run can hold its place.
2. Read all the collections, and list the inbox and the applied folder.
3. `sync-run.js check`. Nothing changed: go to step 8 with `--full no`.
4. If a `.incoming` export is still waiting, wait for the Apps Script to file it (up to 7 minutes), then read the database again.
5. First full run of the day: `db-backup.js save`, upload it, and remove copies older than 14 days.
6. Download the five files **first**, then list and download the applied edits. An edit that lands in between is then refused at the export check, not lost.
7. `hold`, `sync-drive.js`, write its ops, read the database again. If a write fails twice, stop here: an export now would undo the edits in Drive. Then `seal` describes the copy being exported, `export-drive.js`, `hold` again, and upload.
8. Read `state`, then `finish` with the seal. A tap made after the seal counts as new for the next run.

`hold` renews the claim before anything is written or uploaded. A run that has been replaced stops there.

## Putting a copy back
Ask Claude to restore a day. `db-backup.js restore` prints the writes; you see them before anything is written. Items added since the copy are kept unless you ask for an exact restore. Every restored mark gets the time of the restore. Without that, a phone or tablet still holding the bad copy would undo it, because the newest change wins.

## Turning on switch 2 (the owner, about 10 minutes)
1. Open the scheduled task "Multimedia Drive export" at claude.ai/code/routines and choose to edit it. Add an **API** trigger and save. Copy the address and generate the token. The token is shown once.
2. Open the "Multimedia inbox" project at script.google.com. Keep a note of the FOLDER_ID line, replace the code with the new `tools/drive-export/apps-script.gs`, put your FOLDER_ID back, and save.
3. In **Project Settings**, under **Script Properties**, add `SYNC_URL` (the address, ending in `/fire`) and `SYNC_TOKEN` (the token). Save.
4. Straight away, choose **install**, press **Run**, and allow the new permission: the script can now contact an outside address. Do steps 2 to 4 in one sitting, because edits may wait until this is allowed.
5. Choose **testSync** and press **Run**. The log should say "Sync started", with a link to the run.
6. Ten minutes later, look at **Executions**: the newest runs should say Completed.

Never paste the token into a chat. To cancel it, delete it on the task's edit page.

## Done when
Three trials each way, with nobody helping: a change or new title given to Jarvis shows in the room within 30 minutes, and a tap in the room reaches Jarvis within the daytime interval plus 15 minutes.
