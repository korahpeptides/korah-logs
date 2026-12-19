# Changelog

## b98 — 2026-12-19
Labs: "Import file" is now "Import AI file (.json)". Tapping it first shows a short explanation: the button only takes the .json file an AI app makes, lab reports (PDF, Excel, Word, photos) look greyed out in the file window and that is normal, and the easy way in is an AI app plus Paste from AI. From there, "Show me how" opens the guide and "Choose my .json file" opens the file window. If a lab report is picked anyway, a plain message says what to do instead of a confusing error. The guide now says near the top that reports don't go straight in, and spells out how to download and import a .json file, or ask the AI for text instead.

## b97 — 2026-12-14
Protocols can now be set to draw from one batch. In the protocol form, Vial mix has a new "Draws from" list: leave it on "Whichever vial is open" for the old behaviour, or pick a batch (each shows its strength, what's open, sealed vials and lot). The units on Today, the protocol preview and the default vial on the log screen all follow that batch, and the water box edits that batch's water. On the log screen, each vial in "Comes off this vial" now shows its strength, sealed count and lot, and the units change as soon as you pick a different one. When the chosen batch runs out, the app moves to another batch of the same strength. If there isn't one, it never switches to a different strength: Today and the log screen say "Pinned batch is finished, pick a vial." and the one-tap Log button records the dose without touching stock. Shots already logged keep the batch and units they were logged with.

## b96 — 2026-12-14
Put the protocol form, log screen and compound files back exactly as they were in b94. This brings back the dose-change tool, phase templates and the "Picked up where you left off" notice that b95 lost. The batch pin from b95 is removed for now and will come back as its own tested build.

## b95 — 2026-12-14
Batch pin added so a protocol can select which vial batch to draw from. The protocol form lost its dose-change tools, phase templates and the "Picked up where you left off" draft notice.
